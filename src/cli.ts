#!/usr/bin/env node
import { createInterface } from "node:readline/promises";
import { Command } from "commander";
import { resolveAccountPlan } from "./domain/plan-detector.js";
import { computeQuota, formatBytes } from "./domain/quota.js";
import { fetchDriveAbout } from "./google/drive.js";
import {
  type AuthProvider,
  authorizeInteractive,
  DEFAULT_BROKER_URL,
  normalizeBrokerUrl,
  refreshAccessToken,
  refreshAccessTokenViaBroker,
  resolveAccountBrokerUrl,
  revokeToken,
} from "./google/oauth.js";
import {
  type AccountRecord,
  findAccount,
  getStorePath,
  loadStore,
  type OAuthConfig,
  parseGoogleClientSecretsFile,
  removeAccountFromStore,
  saveStore,
  type StoreData,
  upsertAccount,
} from "./storage/store.js";
import {
  type AccountCheckResult,
  renderAccountsTable,
  renderCheckTable,
  renderCsv,
  renderJson,
} from "./ui/table.js";

function sanitizeAlias(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "account";
}

function makeUniqueAlias(
  preferred: string,
  accounts: AccountRecord[],
  currentEmail: string
): string {
  const base = sanitizeAlias(preferred);
  const existingSameEmail = accounts.find(
    (a) => a.email.toLowerCase() === currentEmail.toLowerCase()
  );
  if (existingSameEmail) {
    return base;
  }

  let candidate = base;
  let counter = 2;
  while (
    accounts.some((a) => a.alias.toLowerCase() === candidate.toLowerCase())
  ) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

async function promptText(question: string): Promise<string> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    const answer = await rl.question(question);
    return answer.trim();
  } finally {
    rl.close();
  }
}

function resolveActiveAuthProvider(store: StoreData): AuthProvider | undefined {
  const envBroker =
    process.env.GDC_BROKER_URL?.trim() || process.env.GDS_BROKER_URL?.trim();
  if (envBroker) {
    return { type: "broker", brokerUrl: normalizeBrokerUrl(envBroker) };
  }
  if (store.oauth) {
    return { type: "byo", oauth: store.oauth };
  }
  if (store.brokerUrl?.trim()) {
    return { type: "broker", brokerUrl: normalizeBrokerUrl(store.brokerUrl) };
  }
  if (DEFAULT_BROKER_URL.trim()) {
    return { type: "broker", brokerUrl: normalizeBrokerUrl(DEFAULT_BROKER_URL) };
  }
  return undefined;
}

async function handleInit(opts: {
  broker?: string;
  file?: string;
  clientId?: string;
  clientSecret?: string;
}): Promise<void> {
  const store = loadStore();

  if (opts.broker) {
    const brokerUrl = normalizeBrokerUrl(opts.broker);
    saveStore({ ...store, brokerUrl, oauth: undefined });
    console.log(`Đã lưu cấu hình OAuth Broker (${brokerUrl}) tại ${getStorePath()}`);
    return;
  }

  let oauth: OAuthConfig;

  if (opts.file) {
    oauth = parseGoogleClientSecretsFile(opts.file);
  } else if (opts.clientId && opts.clientSecret) {
    oauth = {
      clientId: opts.clientId.trim(),
      clientSecret: opts.clientSecret.trim(),
    };
  } else {
    const filePath = await promptText(
      "Đường dẫn file client_secret_*.json (nhấn Enter để nhập tay Client ID/Secret): "
    );
    if (filePath) {
      oauth = parseGoogleClientSecretsFile(filePath);
    } else {
      const clientId = await promptText("Google OAuth Client ID: ");
      const clientSecret = await promptText("Google OAuth Client Secret: ");
      if (!clientId || !clientSecret) {
        throw new Error("Client ID và Client Secret không được để trống.");
      }
      oauth = { clientId, clientSecret };
    }
  }

  saveStore({ ...store, oauth, brokerUrl: undefined });
  console.log(`Đã lưu OAuth credentials tại ${getStorePath()}`);
}

async function handleAdd(
  aliasArg: string | undefined,
  opts: { purpose?: string; plan?: string; expires?: string }
): Promise<void> {
  const store = loadStore();
  const provider = resolveActiveAuthProvider(store);
  if (!provider) {
    throw new Error(
      "Chưa cấu hình OAuth. Hãy chạy `gdc init --broker <url>` (hoặc đặt GDC_BROKER_URL) hay `gdc init --file <client_secret.json>`."
    );
  }

  console.log("Đang mở trình duyệt để xác thực Google (scope: drive.file)...");
  const tokens = await authorizeInteractive(provider, {
    onAuthUrl: (url) => {
      console.log(`Nếu trình duyệt không tự mở, hãy truy cập:\n${url}\n`);
    },
  });

  const about = await fetchDriveAbout(tokens.accessToken);
  const quota = computeQuota(about.storageQuota);
  const email = about.user.emailAddress;
  const preferredAlias = aliasArg || email.split("@")[0] || "account";
  const alias = makeUniqueAlias(preferredAlias, store.accounts, email);

  const now = new Date().toISOString();
  const existing = findAccount(store.accounts, email);

  const record: AccountRecord = {
    alias,
    email,
    displayName: about.user.displayName,
    purpose: opts.purpose ?? existing?.purpose,
    manualPlan: opts.plan ?? existing?.manualPlan,
    expiresAt: opts.expires ?? existing?.expiresAt,
    expectedLimitBytes: quota.limitBytes ?? existing?.expectedLimitBytes,
    authSource:
      provider.type === "broker"
        ? { type: "broker", brokerUrl: provider.brokerUrl }
        : { type: "byo" },
    refreshToken: tokens.refreshToken,
    addedAt: existing?.addedAt ?? now,
    updatedAt: now,
  };

  saveStore(upsertAccount(store, record));
  const resolvedPlan = resolveAccountPlan(quota.limitBytes, record);

  console.log(
    `Đã thêm tài khoản [${record.alias}] (${record.email}) — ${resolvedPlan.displayPlan}, đã dùng ${formatBytes(quota.usageBytes)} / ${formatBytes(quota.limitBytes)}.`
  );
}

type SortKey = "free" | "used" | "percent" | "alias";

function sortResults(results: AccountCheckResult[], sortBy?: SortKey): void {
  if (!sortBy) return;

  results.sort((a, b) => {
    if (sortBy === "alias") {
      return a.alias.localeCompare(b.alias);
    }
    if (!a.ok && !b.ok) return a.alias.localeCompare(b.alias);
    if (!a.ok) return 1;
    if (!b.ok) return -1;

    if (sortBy === "used") {
      return b.quota.usageBytes - a.quota.usageBytes;
    }
    if (sortBy === "percent") {
      return (b.quota.usagePercent ?? -1) - (a.quota.usagePercent ?? -1);
    }
    // sortBy === "free": Unlimited (null) sorted first (Infinity)
    const aFree = a.quota.freeBytes ?? Number.POSITIVE_INFINITY;
    const bFree = b.quota.freeBytes ?? Number.POSITIVE_INFINITY;
    return bFree - aFree;
  });
}

async function checkSingleAccount(
  account: AccountRecord,
  store: StoreData
): Promise<AccountCheckResult> {
  try {
    const source = account.authSource ?? { type: "byo" as const };
    let accessToken: string;

    if (source.type === "broker") {
      ({ accessToken } = await refreshAccessTokenViaBroker({
        refreshToken: account.refreshToken,
        brokerUrl: resolveAccountBrokerUrl(source.brokerUrl),
      }));
    } else {
      if (!store.oauth) {
        throw new Error(
          `Thiếu OAuth credentials (BYO) cho tài khoản [${account.alias}]. Hãy chạy \`gdc init --file ...\` hoặc \`gdc add\` lại.`
        );
      }
      ({ accessToken } = await refreshAccessToken({
        refreshToken: account.refreshToken,
        oauth: store.oauth,
      }));
    }

    const about = await fetchDriveAbout(accessToken);
    const quota = computeQuota(about.storageQuota);
    const plan = resolveAccountPlan(quota.limitBytes, {
      manualPlan: account.manualPlan,
      expectedLimitBytes: account.expectedLimitBytes,
    });

    return {
      ok: true,
      alias: account.alias,
      email: about.user.emailAddress || account.email,
      displayName: about.user.displayName ?? account.displayName,
      purpose: account.purpose,
      expiresAt: account.expiresAt,
      quota,
      plan,
    };
  } catch (err) {
    return {
      ok: false,
      alias: account.alias,
      email: account.email,
      purpose: account.purpose,
      expiresAt: account.expiresAt,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function handleCheck(opts: {
  account?: string;
  details?: boolean;
  json?: boolean;
  csv?: boolean;
  sort?: SortKey;
  si?: boolean;
}): Promise<void> {
  const store = loadStore();
  if (store.accounts.length === 0) {
    if (opts.json) {
      console.log(renderJson([]));
    } else if (opts.csv) {
      console.log(renderCsv([]));
    } else {
      console.log(
        "Chưa có tài khoản nào được lưu. Chạy `gdc add` để thêm tài khoản."
      );
    }
    return;
  }

  let targets = store.accounts;
  if (opts.account) {
    const found = findAccount(store.accounts, opts.account);
    if (!found) {
      throw new Error(`Không tìm thấy tài khoản "${opts.account}".`);
    }
    targets = [found];
  }

  const settled = await Promise.allSettled(
    targets.map((acc) => checkSingleAccount(acc, store))
  );

  const results: AccountCheckResult[] = settled.map((item, idx) =>
    item.status === "fulfilled"
      ? item.value
      : {
          ok: false,
          alias: targets[idx].alias,
          email: targets[idx].email,
          purpose: targets[idx].purpose,
          error:
            item.reason instanceof Error
              ? item.reason.message
              : String(item.reason),
        }
  );

  sortResults(results, opts.sort);

  if (opts.json) {
    console.log(renderJson(results));
  } else if (opts.csv) {
    console.log(renderCsv(results, { si: opts.si }));
  } else {
    console.log(
      renderCheckTable(results, { details: opts.details, si: opts.si })
    );
  }

  if (results.length > 0 && results.every((r) => !r.ok)) {
    process.exitCode = 1;
  }
}

function handleTag(
  aliasOrEmail: string,
  opts: {
    plan?: string;
    purpose?: string;
    expires?: string;
    clearPlan?: boolean;
  }
): void {
  const store = loadStore();
  const target = findAccount(store.accounts, aliasOrEmail);
  if (!target) {
    throw new Error(`Không tìm thấy tài khoản "${aliasOrEmail}".`);
  }

  const updated: AccountRecord = {
    ...target,
    purpose: opts.purpose !== undefined ? opts.purpose : target.purpose,
    manualPlan: opts.clearPlan
      ? undefined
      : opts.plan !== undefined
        ? opts.plan
        : target.manualPlan,
    expiresAt: opts.expires !== undefined ? opts.expires : target.expiresAt,
    updatedAt: new Date().toISOString(),
  };

  saveStore(upsertAccount(store, updated));
  console.log(`Đã cập nhật thông tin cho [${updated.alias}] (${updated.email}).`);
}

function handleList(): void {
  const store = loadStore();
  console.log(renderAccountsTable(store.accounts));
}

async function handleRemove(
  aliasOrEmail: string,
  opts: { revoke: boolean }
): Promise<void> {
  const store = loadStore();
  const { store: nextStore, removed } = removeAccountFromStore(
    store,
    aliasOrEmail
  );

  if (!removed) {
    throw new Error(`Không tìm thấy tài khoản "${aliasOrEmail}".`);
  }

  if (opts.revoke) {
    const revoked = await revokeToken(removed.refreshToken);
    if (!revoked) {
      console.warn(
        "Lưu ý: Không thể thu hồi token trực tiếp qua mạng, đã xóa tài khoản khỏi máy."
      );
    }
  }

  saveStore(nextStore);
  console.log(`Đã xóa tài khoản [${removed.alias}] (${removed.email}).`);
}

const program = new Command();

program
  .name("gdc")
  .description(
    "Kiểm tra nhanh dung lượng và trạng thái nhiều tài khoản Google Drive trên terminal."
  )
  .version("1.0.0");

program
  .command("init")
  .description("Cấu hình OAuth Broker hoặc Google OAuth Client ID & Secret cá nhân")
  .option("-b, --broker <url>", "Dùng OAuth Broker URL (Cloudflare Worker) thay cho BYO credentials")
  .option("-f, --file <path>", "Đường dẫn tới file client_secret_*.json")
  .option("--client-id <id>", "OAuth Client ID")
  .option("--client-secret <secret>", "OAuth Client Secret")
  .action(handleInit);

program
  .command("add [alias]")
  .description("Đăng nhập OAuth 1 lần và thêm tài khoản Google vào danh sách")
  .option("--purpose <text>", "Mục đích sử dụng (vd: Cá nhân, Công việc)")
  .option("--plan <text>", "Nhãn gói cước (vd: AI Pro, AI Plus, AI Ultra)")
  .option("--expires <YYYY-MM-DD>", "Ngày hết hạn / gia hạn gói")
  .action(handleAdd);

program
  .command("check", { isDefault: true })
  .description("Kiểm tra song song dung lượng tất cả tài khoản")
  .option("-a, --account <alias>", "Chỉ kiểm tra 1 tài khoản theo alias/email")
  .option("-d, --details", "Hiển thị thêm Drive / Gmail+Photos / Trash")
  .option("--json", "Xuất kết quả dạng JSON")
  .option("--csv", "Xuất kết quả dạng CSV")
  .option("--sort <key>", "Sắp xếp theo: free | used | percent | alias")
  .option("--si", "Hiển thị theo hệ thập phân SI (1000) thay vì 1024")
  .action(handleCheck);

program
  .command("tag <alias>")
  .description("Cập nhật nhãn gói, mục đích sử dụng hoặc ngày hết hạn")
  .option("--plan <text>", "Nhãn gói cước")
  .option("--purpose <text>", "Mục đích sử dụng")
  .option("--expires <YYYY-MM-DD>", "Ngày hết hạn / gia hạn")
  .option("--clear-plan", "Xóa nhãn gói thủ công để quay về tự động suy luận")
  .action(handleTag);

program
  .command("list")
  .description("Liệt kê các tài khoản đã lưu (offline)")
  .action(handleList);

program
  .command("remove <alias>")
  .description("Xóa tài khoản và thu hồi refresh token")
  .option("--no-revoke", "Chỉ xóa khỏi máy, không gọi endpoint thu hồi token")
  .action(handleRemove);

program.parseAsync(process.argv).catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`Lỗi: ${message}`);
  process.exit(1);
});
