import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from "node:crypto";
import { normalizeBrokerUrl } from "../google/oauth.js";
import {
  type AccountAuthSource,
  type AccountRecord,
  filterAccountsByGroup,
  normalizeGroups,
  type OAuthConfig,
  type StoreData,
} from "./store.js";

const SCRYPT_PARAMS = { N: 32768, r: 8, p: 1, keyLen: 32 } as const;
const SCRYPT_MAXMEM = 256 * 1024 * 1024;
const GCM_IV_BYTES = 12;
const GCM_TAG_BYTES = 16;
const MIN_SALT_BYTES = 16;
const MAX_SALT_BYTES = 64;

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
    obj.version === 1 &&
    obj.encrypted === true &&
    obj.kdf === "scrypt" &&
    obj.cipher === "aes-256-gcm" &&
    typeof obj.salt === "string" &&
    typeof obj.iv === "string" &&
    typeof obj.authTag === "string" &&
    typeof obj.ciphertext === "string"
  );
}

function validateKdfParams(params: {
  N: number;
  r: number;
  p: number;
  keyLen: number;
}): { N: number; r: number; p: number; keyLen: number } {
  const { N, r, p, keyLen } = params;
  const isPowerOfTwo = Number.isInteger(N) && N > 0 && (N & (N - 1)) === 0;
  if (
    !isPowerOfTwo ||
    N < 16384 ||
    N > 131072 ||
    !Number.isInteger(r) ||
    r < 1 ||
    r > 16 ||
    !Number.isInteger(p) ||
    p < 1 ||
    p > 8 ||
    keyLen !== 32
  ) {
    throw new Error("Tham số KDF trong file backup không hợp lệ hoặc vượt giới hạn an toàn.");
  }
  return { N, r, p, keyLen };
}

function buildEnvelopeAad(meta: {
  format: "gdc-backup";
  version: 1;
  kdf: "scrypt";
  kdfParams: { N: number; r: number; p: number; keyLen: number };
  cipher: "aes-256-gcm";
  exportedAt: string;
  accountCount: number;
}): Buffer {
  return Buffer.from(
    JSON.stringify({
      format: meta.format,
      version: meta.version,
      kdf: meta.kdf,
      kdfParams: {
        N: meta.kdfParams.N,
        r: meta.kdfParams.r,
        p: meta.kdfParams.p,
        keyLen: meta.kdfParams.keyLen,
      },
      cipher: meta.cipher,
      exportedAt: meta.exportedAt,
      accountCount: meta.accountCount,
    }),
    "utf8"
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
    maxmem: SCRYPT_MAXMEM,
  });
}

export function encryptBackup(
  payload: BackupPayload,
  passphrase: string
): EncryptedBackupEnvelope {
  if (!passphrase) {
    throw new Error("Mật khẩu mã hóa (--passphrase) không được để trống.");
  }

  const salt = randomBytes(MIN_SALT_BYTES);
  const iv = randomBytes(GCM_IV_BYTES);
  const kdfParams = { ...SCRYPT_PARAMS };
  const key = deriveKey(passphrase, salt, kdfParams);
  const plaintext = Buffer.from(JSON.stringify(payload), "utf8");

  const meta = {
    format: "gdc-backup" as const,
    version: 1 as const,
    kdf: "scrypt" as const,
    kdfParams,
    cipher: "aes-256-gcm" as const,
    exportedAt: payload.exportedAt,
    accountCount: payload.accounts.length,
  };

  try {
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(buildEnvelopeAad(meta));
    const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
      ...meta,
      encrypted: true,
      salt: salt.toString("base64"),
      iv: iv.toString("base64"),
      authTag: authTag.toString("base64"),
      ciphertext: ciphertext.toString("base64"),
    };
  } finally {
    key.fill(0);
    plaintext.fill(0);
  }
}

export function decryptBackup(
  envelope: EncryptedBackupEnvelope,
  passphrase: string
): BackupPayload {
  if (!passphrase) {
    throw new Error("Cần cung cấp mật khẩu (passphrase) để giải mã file backup.");
  }

  if (
    envelope.format !== "gdc-backup" ||
    envelope.version !== 1 ||
    envelope.kdf !== "scrypt" ||
    envelope.cipher !== "aes-256-gcm"
  ) {
    throw new Error("Định dạng hoặc phiên bản file backup mã hóa không được hỗ trợ.");
  }

  const params = validateKdfParams(envelope.kdfParams ?? ({} as EncryptedBackupEnvelope["kdfParams"]));

  const salt = Buffer.from(envelope.salt, "base64");
  const iv = Buffer.from(envelope.iv, "base64");
  const authTag = Buffer.from(envelope.authTag, "base64");
  const ciphertext = Buffer.from(envelope.ciphertext, "base64");

  if (
    salt.length < MIN_SALT_BYTES ||
    salt.length > MAX_SALT_BYTES ||
    iv.length !== GCM_IV_BYTES ||
    authTag.length !== GCM_TAG_BYTES
  ) {
    throw new Error("Envelope mã hóa không hợp lệ (sai độ dài salt, iv hoặc authTag).");
  }

  let key: Buffer | undefined;
  let decryptedBuf: Buffer | undefined;
  try {
    key = deriveKey(passphrase, salt, params);
    const decipher = createDecipheriv("aes-256-gcm", key, iv, {
      authTagLength: GCM_TAG_BYTES,
    });
    decipher.setAAD(
      buildEnvelopeAad({
        format: envelope.format,
        version: envelope.version,
        kdf: envelope.kdf,
        kdfParams: params,
        cipher: envelope.cipher,
        exportedAt: envelope.exportedAt,
        accountCount: envelope.accountCount,
      })
    );
    decipher.setAuthTag(authTag);

    decryptedBuf = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);

    const parsed = JSON.parse(decryptedBuf.toString("utf8")) as BackupPayload;
    if (!Array.isArray(parsed.accounts)) {
      throw new Error("Invalid accounts");
    }
    return parsed;
  } catch {
    throw new Error(
      "Giải mã thất bại: mật khẩu không đúng hoặc file backup bị hỏng."
    );
  } finally {
    key?.fill(0);
    decryptedBuf?.fill(0);
  }
}

export function createBackupPayload(
  store: StoreData,
  options?: { group?: string }
): BackupPayload {
  const accounts =
    options?.group !== undefined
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

function isValidAuthSource(source: unknown): source is AccountAuthSource {
  if (typeof source !== "object" || source === null) return false;
  const candidate = source as Partial<AccountAuthSource>;
  if (candidate.type === "byo") return true;
  if (candidate.type === "broker" && typeof candidate.brokerUrl === "string") {
    try {
      normalizeBrokerUrl(candidate.brokerUrl);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

function normalizeAndValidateAccountRecord(item: unknown): AccountRecord {
  if (typeof item !== "object" || item === null) {
    throw new Error("File backup chứa bản ghi tài khoản không hợp lệ.");
  }
  const acc = item as Partial<AccountRecord>;

  if (
    typeof acc.alias !== "string" ||
    !acc.alias.trim() ||
    typeof acc.email !== "string" ||
    !acc.email.trim() ||
    typeof acc.refreshToken !== "string" ||
    !acc.refreshToken.trim()
  ) {
    throw new Error(
      "File backup chứa bản ghi tài khoản thiếu alias, email hoặc refreshToken."
    );
  }

  if (
    acc.groups !== undefined &&
    (!Array.isArray(acc.groups) || acc.groups.some((g) => typeof g !== "string"))
  ) {
    throw new Error(
      `Trường groups của tài khoản "${acc.alias}" phải là mảng chuỗi.`
    );
  }

  if (acc.authSource !== undefined && !isValidAuthSource(acc.authSource)) {
    throw new Error(
      `Trường authSource của tài khoản "${acc.alias}" không hợp lệ.`
    );
  }

  for (const [field, value] of [
    ["displayName", acc.displayName],
    ["purpose", acc.purpose],
    ["manualPlan", acc.manualPlan],
    ["expiresAt", acc.expiresAt],
  ] as const) {
    if (value !== undefined && typeof value !== "string") {
      throw new Error(
        `Trường ${field} của tài khoản "${acc.alias}" phải là chuỗi.`
      );
    }
  }

  if (
    acc.expectedLimitBytes !== undefined &&
    (typeof acc.expectedLimitBytes !== "number" ||
      !Number.isFinite(acc.expectedLimitBytes) ||
      acc.expectedLimitBytes <= 0)
  ) {
    throw new Error(
      `Trường expectedLimitBytes của tài khoản "${acc.alias}" phải là số dương.`
    );
  }

  const now = new Date().toISOString();
  const groups = acc.groups !== undefined ? normalizeGroups(acc.groups) : undefined;
  const normalizedAuthSource: AccountAuthSource | undefined =
    acc.authSource?.type === "broker"
      ? { type: "broker", brokerUrl: normalizeBrokerUrl(acc.authSource.brokerUrl) }
      : acc.authSource;

  return {
    alias: acc.alias.trim(),
    email: acc.email.trim(),
    ...(acc.displayName !== undefined ? { displayName: acc.displayName } : {}),
    ...(acc.purpose !== undefined ? { purpose: acc.purpose } : {}),
    ...(groups && groups.length > 0 ? { groups } : {}),
    ...(acc.manualPlan !== undefined ? { manualPlan: acc.manualPlan } : {}),
    ...(acc.expiresAt !== undefined ? { expiresAt: acc.expiresAt } : {}),
    ...(acc.expectedLimitBytes !== undefined
      ? { expectedLimitBytes: acc.expectedLimitBytes }
      : {}),
    ...(normalizedAuthSource !== undefined
      ? { authSource: normalizedAuthSource }
      : {}),
    refreshToken: acc.refreshToken.trim(),
    addedAt:
      typeof acc.addedAt === "string" && acc.addedAt.trim()
        ? acc.addedAt
        : now,
    updatedAt:
      typeof acc.updatedAt === "string" && acc.updatedAt.trim()
        ? acc.updatedAt
        : now,
  };
}

function validateOptionalOAuth(oauth: unknown): OAuthConfig | undefined {
  if (oauth === undefined) return undefined;
  if (typeof oauth !== "object" || oauth === null) {
    throw new Error("Cấu hình oauth trong file backup không hợp lệ.");
  }
  const obj = oauth as Partial<OAuthConfig>;
  if (
    typeof obj.clientId !== "string" ||
    !obj.clientId.trim() ||
    typeof obj.clientSecret !== "string" ||
    !obj.clientSecret.trim()
  ) {
    throw new Error("Cấu hình oauth trong file backup thiếu clientId hoặc clientSecret.");
  }
  return {
    clientId: obj.clientId.trim(),
    clientSecret: obj.clientSecret.trim(),
  };
}

function resolveMergedAuthConfig(
  sourceData: { brokerUrl?: unknown; oauth?: unknown },
  currentStore: StoreData,
  options?: { replace?: boolean; overwriteAuth?: boolean }
): { brokerUrl?: string; oauth?: OAuthConfig; authConfigSkipped: boolean } {
  const oauth = validateOptionalOAuth(sourceData.oauth);
  const brokerUrl =
    typeof sourceData.brokerUrl === "string" && sourceData.brokerUrl.trim()
      ? normalizeBrokerUrl(sourceData.brokerUrl)
      : sourceData.brokerUrl !== undefined
        ? (() => {
            throw new Error("Trường brokerUrl trong file backup không hợp lệ.");
          })()
        : undefined;

  const hasCurrentAuth = Boolean(currentStore.oauth || currentStore.brokerUrl);
  const canApplyIncoming =
    Boolean(options?.replace) || Boolean(options?.overwriteAuth) || !hasCurrentAuth;

  if (canApplyIncoming) {
    if (oauth) {
      return { oauth, brokerUrl: undefined, authConfigSkipped: false };
    }
    if (brokerUrl) {
      return { brokerUrl, oauth: undefined, authConfigSkipped: false };
    }
  }

  return {
    brokerUrl: currentStore.brokerUrl,
    oauth: currentStore.oauth,
    authConfigSkipped: !canApplyIncoming && Boolean(oauth || brokerUrl),
  };
}

export function parseAndMergeBackup(
  raw: string,
  currentStore: StoreData,
  options?: { passphrase?: string; replace?: boolean; overwriteAuth?: boolean }
): {
  store: StoreData;
  importedCount: number;
  addedCount: number;
  updatedCount: number;
  wasEncrypted: boolean;
  authConfigSkipped: boolean;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("File backup không phải JSON hợp lệ.");
  }

  let wasEncrypted = false;
  let sourceData: {
    brokerUrl?: unknown;
    oauth?: unknown;
    accounts: unknown[];
  };

  if (
    typeof parsed === "object" &&
    parsed !== null &&
    (parsed as { encrypted?: unknown }).encrypted === true
  ) {
    if (!isEncryptedBackup(parsed)) {
      throw new Error(
        "Định dạng hoặc phiên bản file backup mã hóa không được hỗ trợ."
      );
    }
    wasEncrypted = true;
    sourceData = decryptBackup(parsed, options?.passphrase ?? "");
  } else if (
    typeof parsed === "object" &&
    parsed !== null &&
    Array.isArray((parsed as { accounts?: unknown }).accounts)
  ) {
    sourceData = parsed as {
      brokerUrl?: unknown;
      oauth?: unknown;
      accounts: unknown[];
    };
  } else {
    throw new Error("Cấu trúc file backup không hợp lệ.");
  }

  const incomingAccounts = sourceData.accounts.map(normalizeAndValidateAccountRecord);
  const { authConfigSkipped, ...authConfig } = resolveMergedAuthConfig(
    sourceData,
    currentStore,
    options
  );

  if (options?.replace) {
    const nextAccounts: AccountRecord[] = [];
    for (const incoming of incomingAccounts) {
      const emailLower = incoming.email.toLowerCase();
      const existingIdx = nextAccounts.findIndex(
        (acc) => acc.email.toLowerCase() === emailLower
      );
      const safeAlias = resolveUniqueAliasForImport(
        incoming.alias,
        nextAccounts,
        incoming.email
      );
      const normalized = { ...incoming, alias: safeAlias };
      if (existingIdx >= 0) {
        nextAccounts[existingIdx] = normalized;
      } else {
        nextAccounts.push(normalized);
      }
    }

    return {
      store: {
        version: 1,
        ...authConfig,
        accounts: nextAccounts,
      },
      importedCount: incomingAccounts.length,
      addedCount: nextAccounts.length,
      updatedCount: 0,
      wasEncrypted,
      authConfigSkipped,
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
        authSource: incoming.authSource,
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
      ...authConfig,
      accounts: nextAccounts,
    },
    importedCount: incomingAccounts.length,
    addedCount,
    updatedCount,
    wasEncrypted,
    authConfigSkipped,
  };
}
