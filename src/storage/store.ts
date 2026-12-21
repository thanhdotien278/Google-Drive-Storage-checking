import { randomBytes } from "node:crypto";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";

export interface OAuthConfig {
  clientId: string;
  clientSecret: string;
}

export type AccountAuthSource =
  | { type: "byo" }
  | { type: "broker"; brokerUrl: string };

export interface AccountRecord {
  alias: string;
  email: string;
  displayName?: string;
  purpose?: string;
  groups?: string[];
  manualPlan?: string;
  expiresAt?: string;
  expectedLimitBytes?: number;
  authSource?: AccountAuthSource;
  refreshToken: string;
  addedAt: string;
  updatedAt: string;
}

export function normalizeGroups(input?: string | string[]): string[] {
  if (!input) return [];
  const rawList = Array.isArray(input) ? input : input.split(",");
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const item of rawList) {
    const cleaned = item.trim().toLowerCase();
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    normalized.push(cleaned);
  }
  return normalized;
}

export function filterAccountsByGroup(
  accounts: AccountRecord[],
  groupFilter?: string
): AccountRecord[] {
  if (groupFilter === undefined) return accounts;
  const targets = normalizeGroups(groupFilter);
  if (targets.length === 0) return [];

  return accounts.filter((acc) => {
    const accGroups = normalizeGroups(acc.groups);
    return accGroups.some((g) => targets.includes(g));
  });
}

export interface StoreData {
  version: 1;
  oauth?: OAuthConfig;
  brokerUrl?: string;
  accounts: AccountRecord[];
}

export function getConfigDir(): string {
  return (
    process.env.GDC_CONFIG_DIR?.trim() ||
    process.env.GDS_CONFIG_DIR?.trim() ||
    path.join(os.homedir(), ".config", "gdc")
  );
}

export function getStorePath(): string {
  return path.join(getConfigDir(), "store.json");
}

function getLegacyStorePath(): string {
  return path.join(os.homedir(), ".config", "gds", "store.json");
}

function emptyStore(): StoreData {
  return { version: 1, accounts: [] };
}

export function loadStore(): StoreData {
  const hasEnvOverride = Boolean(
    process.env.GDC_CONFIG_DIR?.trim() || process.env.GDS_CONFIG_DIR?.trim()
  );
  const storePath = getStorePath();
  const targetPath =
    existsSync(storePath) || hasEnvOverride
      ? storePath
      : getLegacyStorePath();

  if (!existsSync(targetPath)) {
    return emptyStore();
  }

  if (process.platform !== "win32") {
    try {
      const mode = statSync(targetPath).mode & 0o077;
      if (mode !== 0) {
        console.warn(
          `Cảnh báo bảo mật: File cấu hình ${targetPath} đang có quyền truy cập quá rộng. Hãy chạy: chmod 600 "${targetPath}"`
        );
      }
    } catch {
    }
  }

  const raw = readFileSync(targetPath, "utf8");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`File cấu hình bị lỗi JSON tại ${targetPath}`);
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !Array.isArray((parsed as StoreData).accounts)
  ) {
    throw new Error(`Cấu trúc store không hợp lệ tại ${targetPath}`);
  }

  const data = parsed as StoreData;
  return {
    version: 1,
    oauth: data.oauth,
    brokerUrl: data.brokerUrl,
    accounts: data.accounts,
  };
}

export function saveStore(data: StoreData): void {
  const configDir = getConfigDir();
  const storePath = getStorePath();

  mkdirSync(configDir, { recursive: true, mode: 0o700 });
  chmodSync(configDir, 0o700);

  const tmpPath = path.join(
    configDir,
    `.store.${process.pid}.${randomBytes(12).toString("hex")}.tmp`
  );
  const payload = JSON.stringify(data, null, 2) + "\n";

  writeFileSync(tmpPath, payload, { encoding: "utf8", mode: 0o600, flag: "wx" });
  chmodSync(tmpPath, 0o600);
  renameSync(tmpPath, storePath);
  chmodSync(storePath, 0o600);
}

export function findAccount(
  accounts: AccountRecord[],
  aliasOrEmail: string
): AccountRecord | undefined {
  const needle = aliasOrEmail.trim().toLowerCase();
  return accounts.find(
    (acc) =>
      acc.alias.toLowerCase() === needle || acc.email.toLowerCase() === needle
  );
}

export function upsertAccount(
  store: StoreData,
  account: AccountRecord
): StoreData {
  const idx = store.accounts.findIndex(
    (acc) =>
      acc.email.toLowerCase() === account.email.toLowerCase() ||
      acc.alias.toLowerCase() === account.alias.toLowerCase()
  );

  const accounts = [...store.accounts];
  if (idx >= 0) {
    accounts[idx] = account;
  } else {
    accounts.push(account);
  }

  return { ...store, accounts };
}

export function removeAccountFromStore(
  store: StoreData,
  aliasOrEmail: string
): { store: StoreData; removed?: AccountRecord } {
  const target = findAccount(store.accounts, aliasOrEmail);
  if (!target) {
    return { store };
  }

  return {
    store: {
      ...store,
      accounts: store.accounts.filter((acc) => acc !== target),
    },
    removed: target,
  };
}

export function parseGoogleClientSecretsFile(filePath: string): OAuthConfig {
  const resolved = path.resolve(filePath);
  if (!existsSync(resolved)) {
    throw new Error(`Không tìm thấy file credentials: ${resolved}`);
  }

  const parsed = JSON.parse(readFileSync(resolved, "utf8")) as Record<
    string,
    { client_id?: string; client_secret?: string } | undefined
  >;
  const root = parsed.installed ?? parsed.web;

  if (!root?.client_id || !root?.client_secret) {
    throw new Error(
      "File JSON không hợp lệ: thiếu trường installed.client_id / client_secret (hoặc web.*)."
    );
  }

  return {
    clientId: root.client_id.trim(),
    clientSecret: root.client_secret.trim(),
  };
}
