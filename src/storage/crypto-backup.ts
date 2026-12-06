import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from "node:crypto";
import {
  type AccountRecord,
  filterAccountsByGroup,
  type OAuthConfig,
  type StoreData,
} from "./store.js";

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, keyLen: 32 } as const;

export interface BackupPayload {
  format: "gdc-backup";
  version: 1;
  exportedAt: string;
  brokerUrl?: string;
  oauth?: OAuthConfig;
  accounts: AccountRecord[];
}

export interface EncryptedBackupEnvelope {
  format: "gdc-backup";
  version: 1;
  encrypted: true;
  kdf: "scrypt";
  kdfParams: { N: number; r: number; p: number; keyLen: number };
  cipher: "aes-256-gcm";
  salt: string;
  iv: string;
  authTag: string;
  ciphertext: string;
  exportedAt: string;
  accountCount: number;
}

export function isEncryptedBackup(
  data: unknown
): data is EncryptedBackupEnvelope {
  if (typeof data !== "object" || data === null) return false;
  const obj = data as Partial<EncryptedBackupEnvelope>;
  return (
    obj.format === "gdc-backup" &&
    obj.encrypted === true &&
    obj.cipher === "aes-256-gcm" &&
    typeof obj.salt === "string" &&
    typeof obj.iv === "string" &&
    typeof obj.authTag === "string" &&
    typeof obj.ciphertext === "string"
  );
}

function deriveKey(
  passphrase: string,
  salt: Buffer,
  params: { N: number; r: number; p: number; keyLen: number }
): Buffer {
  if (!passphrase) {
    throw new Error("Mật khẩu (passphrase) không được để trống.");
  }
  return scryptSync(passphrase, salt, params.keyLen, {
    N: params.N,
    r: params.r,
    p: params.p,
  });
}

/**
 * Encrypt a backup payload with scrypt + AES-256-GCM.
 */
export function encryptBackup(
  payload: BackupPayload,
  passphrase: string
): EncryptedBackupEnvelope {
  if (!passphrase) {
    throw new Error("Mật khẩu mã hóa (--passphrase) không được để trống.");
  }

  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = deriveKey(passphrase, salt, SCRYPT_PARAMS);

  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    format: "gdc-backup",
    version: 1,
    encrypted: true,
    kdf: "scrypt",
    kdfParams: { ...SCRYPT_PARAMS },
    cipher: "aes-256-gcm",
    salt: salt.toString("base64"),
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
    ciphertext: ciphertext.toString("base64"),
    exportedAt: payload.exportedAt,
    accountCount: payload.accounts.length,
  };
}

/**
 * Decrypt an AES-256-GCM encrypted backup envelope using the user's passphrase.
 */
export function decryptBackup(
  envelope: EncryptedBackupEnvelope,
  passphrase: string
): BackupPayload {
  if (!passphrase) {
    throw new Error("Cần cung cấp mật khẩu (passphrase) để giải mã file backup.");
  }

  const params = envelope.kdfParams ?? SCRYPT_PARAMS;
  if (
    typeof params.N !== "number" ||
    typeof params.r !== "number" ||
    typeof params.p !== "number" ||
    typeof params.keyLen !== "number"
  ) {
    throw new Error("Tham số KDF trong file backup không hợp lệ.");
  }

  try {
    const salt = Buffer.from(envelope.salt, "base64");
    const iv = Buffer.from(envelope.iv, "base64");
    const authTag = Buffer.from(envelope.authTag, "base64");
    const ciphertext = Buffer.from(envelope.ciphertext, "base64");
    const key = deriveKey(passphrase, salt, params);

    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");

    const parsed = JSON.parse(decrypted) as BackupPayload;
    if (!Array.isArray(parsed.accounts)) {
      throw new Error("Invalid accounts");
    }
    return parsed;
  } catch {
    throw new Error(
      "Giải mã thất bại: mật khẩu không đúng hoặc file backup bị hỏng."
    );
  }
}

export function createBackupPayload(
  store: StoreData,
  options?: { group?: string }
): BackupPayload {
  const accounts = options?.group
    ? filterAccountsByGroup(store.accounts, options.group)
    : store.accounts;

  return {
    format: "gdc-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    ...(store.brokerUrl ? { brokerUrl: store.brokerUrl } : {}),
    ...(store.oauth ? { oauth: store.oauth } : {}),
    accounts: accounts.map((acc) => ({ ...acc })),
  };
}

export function serializeBackup(
  store: StoreData,
  options?: { group?: string; encrypted?: boolean; passphrase?: string }
): string {
  const payload = createBackupPayload(store, { group: options?.group });
  if (options?.encrypted) {
    const envelope = encryptBackup(payload, options.passphrase ?? "");
    return JSON.stringify(envelope, null, 2) + "\n";
  }
  return JSON.stringify(payload, null, 2) + "\n";
}

function resolveUniqueAliasForImport(
  preferredAlias: string,
  existingAccounts: AccountRecord[],
  email: string
): string {
  const emailLower = email.toLowerCase();
  const base = preferredAlias.trim() || "account";
  const isConflict = (candidate: string): boolean =>
    existingAccounts.some(
      (acc) =>
        acc.alias.toLowerCase() === candidate.toLowerCase() &&
        acc.email.toLowerCase() !== emailLower
    );

  if (!isConflict(base)) return base;

  let counter = 2;
  while (isConflict(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

function isValidAccountRecord(item: unknown): item is AccountRecord {
  if (typeof item !== "object" || item === null) return false;
  const acc = item as Partial<AccountRecord>;
  return (
    typeof acc.alias === "string" &&
    acc.alias.trim().length > 0 &&
    typeof acc.email === "string" &&
    acc.email.trim().length > 0 &&
    typeof acc.refreshToken === "string" &&
    acc.refreshToken.trim().length > 0
  );
}

/**
 * Parse raw JSON (encrypted backup, plaintext backup, or raw store.json) and merge/replace into store.
 */
export function parseAndMergeBackup(
  raw: string,
  currentStore: StoreData,
  options?: { passphrase?: string; replace?: boolean }
): {
  store: StoreData;
  importedCount: number;
  addedCount: number;
  updatedCount: number;
  wasEncrypted: boolean;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("File backup không phải JSON hợp lệ.");
  }

  let wasEncrypted = false;
  let sourceData: {
    brokerUrl?: string;
    oauth?: OAuthConfig;
    accounts: AccountRecord[];
  };

  if (isEncryptedBackup(parsed)) {
    wasEncrypted = true;
    const decrypted = decryptBackup(parsed, options?.passphrase ?? "");
    sourceData = decrypted;
  } else if (
    typeof parsed === "object" &&
    parsed !== null &&
    Array.isArray((parsed as { accounts?: unknown }).accounts)
  ) {
    sourceData = parsed as {
      brokerUrl?: string;
      oauth?: OAuthConfig;
      accounts: AccountRecord[];
    };
  } else {
    throw new Error("Cấu trúc file backup không hợp lệ.");
  }

  const incomingAccounts = sourceData.accounts.filter(isValidAccountRecord);
  if (incomingAccounts.length !== sourceData.accounts.length) {
    throw new Error(
      "File backup chứa bản ghi tài khoản thiếu alias, email hoặc refreshToken."
    );
  }

  if (options?.replace) {
    return {
      store: {
        version: 1,
        brokerUrl: sourceData.brokerUrl ?? currentStore.brokerUrl,
        oauth: sourceData.oauth ?? currentStore.oauth,
        accounts: incomingAccounts.map((acc) => ({ ...acc })),
      },
      importedCount: incomingAccounts.length,
      addedCount: incomingAccounts.length,
      updatedCount: 0,
      wasEncrypted,
    };
  }

  const nextAccounts = currentStore.accounts.map((acc) => ({ ...acc }));
  let addedCount = 0;
  let updatedCount = 0;

  for (const incoming of incomingAccounts) {
    const emailLower = incoming.email.toLowerCase();
    const existingIdx = nextAccounts.findIndex(
      (acc) => acc.email.toLowerCase() === emailLower
    );

    if (existingIdx >= 0) {
      nextAccounts[existingIdx] = {
        ...nextAccounts[existingIdx],
        ...incoming,
        alias: resolveUniqueAliasForImport(
          incoming.alias,
          nextAccounts,
          incoming.email
        ),
      };
      updatedCount += 1;
    } else {
      const safeAlias = resolveUniqueAliasForImport(
        incoming.alias,
        nextAccounts,
        incoming.email
      );
      nextAccounts.push({
        ...incoming,
        alias: safeAlias,
      });
      addedCount += 1;
    }
  }

  return {
    store: {
      version: 1,
      brokerUrl: sourceData.brokerUrl ?? currentStore.brokerUrl,
      oauth: sourceData.oauth ?? currentStore.oauth,
      accounts: nextAccounts,
    },
    importedCount: incomingAccounts.length,
    addedCount,
    updatedCount,
    wasEncrypted,
  };
}
