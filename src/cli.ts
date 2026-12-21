#!/usr/bin/env node
import { randomBytes } from "node:crypto";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { pathToFileURL } from "node:url";
import { Command, Option } from "commander";
import { resolveAccountPlan } from "./domain/plan-detector.js";
import { computeQuota, formatBytes } from "./domain/quota.js";
import { fetchDriveAbout } from "./google/drive.js";
import {
  type AuthProvider,
  authorizeInteractive,
  DEFAULT_BROKER_URL,
  normalizeBrokerUrl,
  openBrowser,
  refreshAccessToken,
  refreshAccessTokenViaBroker,
  resolveAccountBrokerUrl,
  revokeToken,
} from "./google/oauth.js";
import {
  isEncryptedBackup,
  parseAndMergeBackup,
  serializeBackup,
} from "./storage/crypto-backup.js";
import {
  type AccountRecord,
  filterAccountsByGroup,
  findAccount,
  getStorePath,
  loadStore,
  normalizeGroups,
  type OAuthConfig,
  parseGoogleClientSecretsFile,
  removeAccountFromStore,
  saveStore,
  type StoreData,
  upsertAccount,
} from "./storage/store.js";
import { renderHtmlReport } from "./ui/report.js";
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

async function promptSecret(question: string): Promise<string> {
  if (!process.stdin.isTTY) {
    throw new Error(
      "Thiếu passphrase trong môi trường non-interactive. Hãy truyền `--passphrase-file <path>`, biến `GDC_PASSPHRASE` hoặc `--passphrase <text>`."
    );
  }

  return new Promise<string>((resolve, reject) => {
    const stdin = process.stdin;
    const out = process.stderr;
    const wasRaw = Boolean(stdin.isRaw);
    let value = "";
    let settled = false;

    out.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    const cleanup = () => {
      stdin.removeListener("data", onData);
      stdin.removeListener("error", onError);
      stdin.removeListener("end", onEnd);
      if (stdin.isTTY) {
        stdin.setRawMode(wasRaw);
      }
      stdin.pause();
    };

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const onError = (err: Error) => fail(err);
    const onEnd = () => fail(new Error("Đã hủy nhập mật khẩu (EOF)."));

    const onData = (chunk: string) => {
      if (chunk.startsWith("\u001b")) {
        return;
      }
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          out.write("\n");
          settled = true;
          cleanup();
          resolve(value);
          return;
        }
        if (ch === "\u0003" || ch === "\u0004") {
          out.write("\n");
          fail(new Error("Đã hủy nhập mật khẩu."));
          return;
        }
        if (ch === "\u007f" || ch === "\b") {
          const chars = Array.from(value);
          chars.pop();
          value = chars.join("");
          continue;
        }
        if (ch.charCodeAt(0) < 0x20) {
          continue;
        }
        value += ch;
      }
    };

    stdin.on("data", onData);
    stdin.on("error", onError);
    stdin.on("end", onEnd);
  });
}

function readPassphraseFile(filePath: string): string {
  const resolved = path.resolve(filePath);
  if (!existsSync(resolved)) {
    throw new Error(`Không tìm thấy file passphrase: ${resolved}`);
  }
  const value = readFileSync(resolved, "utf8").replace(/\r?\n$/, "");
  if (!value) {
    throw new Error(`File passphrase bị trống: ${resolved}`);
  }
  return value;
}

async function resolvePassphrase(
  explicitPassphrase?: string,
  promptLabel = "Nhập passphrase: ",
  options?: { confirm?: boolean; passphraseFile?: string }
): Promise<string> {
  if (explicitPassphrase !== undefined && options?.passphraseFile !== undefined) {
    throw new Error("Không dùng đồng thời `--passphrase` và `--passphrase-file`.");
  }

  if (options?.passphraseFile !== undefined) {
    return readPassphraseFile(options.passphraseFile);
  }

  if (explicitPassphrase !== undefined && explicitPassphrase !== "") {
    console.error(
      "Cảnh báo: Truyền --passphrase trực tiếp qua dòng lệnh có thể lộ mật khẩu trong shell history/process list. Khuyến nghị dùng --passphrase-file, GDC_PASSPHRASE hoặc nhập tương tác."
    );
    return explicitPassphrase;
  }

  const envPassphrase = process.env.GDC_PASSPHRASE;
  if (envPassphrase !== undefined && envPassphrase !== "") {
    return envPassphrase;
  }

  const entered = await promptSecret(promptLabel);
  if (!entered) {
    throw new Error("Passphrase không được để trống.");
  }
  if (options?.confirm) {
    const confirmed = await promptSecret("Nhập lại passphrase để xác nhận: ");
    if (entered !== confirmed) {
      throw new Error("Hai lần nhập passphrase không khớp.");
    }
  }
  return entered;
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
    console.error(
      "Cảnh báo: Truyền --client-secret qua dòng lệnh có thể lộ secret trong shell history/process list. Khuyến nghị dùng `--file` hoặc nhập tương tác."
    );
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
      const clientSecret = (
        process.stdin.isTTY
          ? await promptSecret("Google OAuth Client Secret: ")
          : await promptText("Google OAuth Client Secret: ")
      ).trim();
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
  opts: { purpose?: string; plan?: string; expires?: string; group?: string }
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
  const parsedGroups =
    opts.group !== undefined
      ? normalizeGroups(opts.group)
      : existing?.groups;

  const record: AccountRecord = {
    alias,
    email,
    displayName: about.user.displayName,
    purpose: opts.purpose ?? existing?.purpose,
    groups: parsedGroups && parsedGroups.length > 0 ? parsedGroups : undefined,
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
      groups: account.groups,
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
      groups: account.groups,
      expiresAt: account.expiresAt,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

function assertValidGroupFlag(group?: string): void {
  if (group !== undefined && normalizeGroups(group).length === 0) {
    throw new Error("Giá trị `--group` không hợp lệ hoặc bị trống.");
  }
}

async function runAccountChecks(
  store: StoreData,
  opts: { account?: string; group?: string; sort?: SortKey }
): Promise<{
  results: AccountCheckResult[];
  emptyReason?: "no_accounts" | "no_group_match";
}> {
  if (opts.account && opts.group !== undefined) {
    throw new Error("Không dùng đồng thời `--account` và `--group`.");
  }
  assertValidGroupFlag(opts.group);

  if (store.accounts.length === 0) {
    return { results: [], emptyReason: "no_accounts" };
  }

  let targets = store.accounts;
  if (opts.account) {
    const found = findAccount(store.accounts, opts.account);
    if (!found) {
      throw new Error(`Không tìm thấy tài khoản "${opts.account}".`);
    }
    targets = [found];
  } else if (opts.group !== undefined) {
    targets = filterAccountsByGroup(store.accounts, opts.group);
    if (targets.length === 0) {
      return { results: [], emptyReason: "no_group_match" };
    }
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
          groups: targets[idx].groups,
          expiresAt: targets[idx].expiresAt,
          error:
            item.reason instanceof Error
              ? item.reason.message
              : String(item.reason),
        }
  );

  sortResults(results, opts.sort);
  return { results };
}

async function handleCheck(opts: {
  account?: string;
  group?: string;
  details?: boolean;
  json?: boolean;
  csv?: boolean;
  sort?: SortKey;
  si?: boolean;
}): Promise<void> {
  const store = loadStore();
  const { results, emptyReason } = await runAccountChecks(store, opts);

  if (emptyReason) {
    if (opts.json) {
      console.log(renderJson([]));
    } else if (opts.csv) {
      console.log(renderCsv([], { si: opts.si }));
    } else if (emptyReason === "no_group_match") {
      console.log(`Không có tài khoản nào thuộc nhóm "${opts.group}".`);
    } else {
      console.log(
        "Chưa có tài khoản nào được lưu. Chạy `gdc add` để thêm tài khoản."
      );
    }
    return;
  }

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

async function handleReport(opts: {
  out?: string;
  account?: string;
  group?: string;
  sort?: SortKey;
  si?: boolean;
  title?: string;
  open?: boolean;
}): Promise<void> {
  const store = loadStore();
  const { results, emptyReason } = await runAccountChecks(store, opts);

  if (emptyReason === "no_accounts") {
    throw new Error(
      "Chưa có tài khoản nào được lưu. Hãy chạy `gdc add` trước khi tạo báo cáo."
    );
  }
  if (emptyReason === "no_group_match") {
    throw new Error(`Không có tài khoản nào thuộc nhóm "${opts.group}".`);
  }

  const outPath = path.resolve(opts.out?.trim() || "gdc-report.html");
  const outDir = path.dirname(outPath);
  mkdirSync(outDir, { recursive: true });
  const html = renderHtmlReport(results, {
    title: opts.title,
    si: opts.si,
    groupFilter: opts.group,
    sort: opts.sort,
  });
  const tmpPath = path.join(
    outDir,
    `.${path.basename(outPath)}.${process.pid}.${randomBytes(12).toString("hex")}.tmp`
  );
  writeFileSync(tmpPath, html, { encoding: "utf8", mode: 0o600, flag: "wx" });
  chmodSync(tmpPath, 0o600);
  renameSync(tmpPath, outPath);
  chmodSync(outPath, 0o600);

  console.log(
    `Đã xuất báo cáo HTML (${results.length} tài khoản) tại ${outPath}`
  );
  if (opts.open) {
    openBrowser(pathToFileURL(outPath).href);
  }
  if (results.length > 0 && results.every((r) => !r.ok)) {
    process.exitCode = 1;
  }
}

function resolveUpdatedGroups(
  existing: string[] | undefined,
  opts: {
    group?: string;
    addGroup?: string;
    removeGroup?: string;
    clearGroups?: boolean;
  }
): string[] | undefined {
  const touched =
    Boolean(opts.clearGroups) ||
    opts.group !== undefined ||
    opts.addGroup !== undefined ||
    opts.removeGroup !== undefined;
  if (!touched) {
    return existing;
  }

  let next = opts.clearGroups
    ? []
    : opts.group !== undefined
      ? normalizeGroups(opts.group)
      : normalizeGroups(existing);

  if (opts.clearGroups && opts.group !== undefined) {
    next = normalizeGroups(opts.group);
  }
  if (opts.addGroup !== undefined) {
    next = normalizeGroups([...next, ...normalizeGroups(opts.addGroup)]);
  }
  if (opts.removeGroup !== undefined) {
    const toRemove = new Set(normalizeGroups(opts.removeGroup));
    next = next.filter((g) => !toRemove.has(g));
  }

  return next.length > 0 ? next : undefined;
}

function handleTag(
  aliasOrEmail: string,
  opts: {
    plan?: string;
    purpose?: string;
    expires?: string;
    clearPlan?: boolean;
    group?: string;
    addGroup?: string;
    removeGroup?: string;
    clearGroups?: boolean;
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
    groups: resolveUpdatedGroups(target.groups, opts),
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

function handleList(opts: { group?: string }): void {
  assertValidGroupFlag(opts.group);
  const store = loadStore();
  const accounts =
    opts.group !== undefined
      ? filterAccountsByGroup(store.accounts, opts.group)
      : store.accounts;

  if (opts.group !== undefined && accounts.length === 0) {
    console.log(`Không có tài khoản nào thuộc nhóm "${opts.group}".`);
    return;
  }

  console.log(renderAccountsTable(accounts));
}

async function handleExport(opts: {
  out?: string;
  group?: string;
  encrypted?: boolean;
  passphrase?: string;
  passphraseFile?: string;
}): Promise<void> {
  assertValidGroupFlag(opts.group);
  if (
    (opts.passphrase !== undefined || opts.passphraseFile !== undefined) &&
    !opts.encrypted
  ) {
    throw new Error(
      "Cần truyền kèm cờ `--encrypted` khi sử dụng `--passphrase` hoặc `--passphrase-file`."
    );
  }

  const store = loadStore();
  const matched =
    opts.group !== undefined
      ? filterAccountsByGroup(store.accounts, opts.group)
      : store.accounts;

  if (matched.length === 0) {
    throw new Error(
      opts.group !== undefined
        ? `Không có tài khoản nào thuộc nhóm "${opts.group}" để export.`
        : "Chưa có tài khoản nào để export."
    );
  }

  let passphrase: string | undefined;
  if (opts.encrypted) {
    passphrase = await resolvePassphrase(
      opts.passphrase,
      "Nhập passphrase để mã hóa backup: ",
      { confirm: true, passphraseFile: opts.passphraseFile }
    );
    if (passphrase.length < 12) {
      console.error(
        "Cảnh báo: Passphrase ngắn hơn 12 ký tự có thể dễ bị brute-force offline."
      );
    }
  } else {
    console.error(
      "Cảnh báo: File backup không mã hóa chứa refreshToken. Khuyến nghị dùng `--encrypted`."
    );
  }

  const serialized = serializeBackup(store, {
    group: opts.group,
    encrypted: opts.encrypted,
    passphrase,
  });

  if (opts.out === "-") {
    process.stdout.write(serialized);
    return;
  }

  const defaultName = opts.encrypted ? "gdc-backup.enc.json" : "gdc-backup.json";
  const outPath = path.resolve(opts.out?.trim() || defaultName);
  const outDir = path.dirname(outPath);
  mkdirSync(outDir, { recursive: true });
  const tmpPath = path.join(
    outDir,
    `.${path.basename(outPath)}.${process.pid}.${randomBytes(12).toString("hex")}.tmp`
  );
  writeFileSync(tmpPath, serialized, {
    encoding: "utf8",
    mode: 0o600,
    flag: "wx",
  });
  chmodSync(tmpPath, 0o600);
  renameSync(tmpPath, outPath);
  chmodSync(outPath, 0o600);

  const permNote = process.platform === "win32" ? "" : " (quyền 0600)";
  console.log(
    `Đã export ${matched.length} tài khoản (${opts.encrypted ? "AES-256-GCM encrypted" : "plaintext"}) tới ${outPath}${permNote}.`
  );
}

async function handleImport(
  fileArg: string,
  opts: {
    passphrase?: string;
    passphraseFile?: string;
    replace?: boolean;
    overwriteAuth?: boolean;
  }
): Promise<void> {
  const filePath = path.resolve(fileArg);
  if (!existsSync(filePath)) {
    throw new Error(`Không tìm thấy file backup: ${filePath}`);
  }

  const raw = readFileSync(filePath, "utf8");
  let parsedPreview: unknown;
  try {
    parsedPreview = JSON.parse(raw);
  } catch {
    throw new Error("File backup không phải JSON hợp lệ.");
  }

  const passphrase = isEncryptedBackup(parsedPreview)
    ? await resolvePassphrase(opts.passphrase, "Nhập passphrase để giải mã backup: ", {
        passphraseFile: opts.passphraseFile,
      })
    : opts.passphrase;

  const currentStore = loadStore();
  const result = parseAndMergeBackup(raw, currentStore, {
    passphrase,
    replace: opts.replace,
    overwriteAuth: opts.overwriteAuth,
  });

  saveStore(result.store);
  if (result.authConfigSkipped) {
    console.error(
      "Lưu ý: Đã giữ nguyên cấu hình OAuth/Broker hiện tại (truyền `--overwrite-auth` nếu muốn ghi đè từ file backup)."
    );
  }

  const customBrokers = new Set<string>();
  if (result.store.brokerUrl && result.store.brokerUrl !== DEFAULT_BROKER_URL) {
    customBrokers.add(result.store.brokerUrl);
  }
  for (const acc of result.store.accounts) {
    if (
      acc.authSource?.type === "broker" &&
      acc.authSource.brokerUrl !== DEFAULT_BROKER_URL
    ) {
      customBrokers.add(acc.authSource.brokerUrl);
    }
  }
  if (customBrokers.size > 0) {
    console.error(
      `Cảnh báo bảo mật: Phát hiện OAuth Broker tùy chỉnh khác mặc định (${Array.from(customBrokers).join(", ")}). Hãy đảm bảo bạn tin tưởng server này trước khi chạy \`gdc add\` hoặc \`gdc check\`.`
    );
  }

  const modeLabel = opts.replace
    ? `ghi đè (${result.importedCount} tài khoản)`
    : `gộp ${result.importedCount} tài khoản (thêm ${result.addedCount}, cập nhật ${result.updatedCount})`;
  console.log(
    `Đã import thành công từ ${filePath}${result.wasEncrypted ? " [đã giải mã]" : ""}: ${modeLabel}. Tổng hiện có ${result.store.accounts.length} tài khoản.`
  );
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
  .option("-g, --group <groups>", "Gắn nhóm phân loại, cách nhau bởi dấu phẩy (vd: work,ai-pro)")
  .option("--plan <text>", "Nhãn gói cước (vd: AI Pro, AI Plus, AI Ultra)")
  .option("--expires <YYYY-MM-DD>", "Ngày hết hạn / gia hạn gói")
  .action(handleAdd);

program
  .command("check", { isDefault: true })
  .description("Kiểm tra song song dung lượng tất cả tài khoản")
  .option("-a, --account <alias>", "Chỉ kiểm tra 1 tài khoản theo alias/email")
  .option("-g, --group <groups>", "Lọc tài khoản theo nhóm (vd: work,backup)")
  .option("-d, --details", "Hiển thị thêm Drive / Gmail+Photos / Trash")
  .option("--json", "Xuất kết quả dạng JSON")
  .option("--csv", "Xuất kết quả dạng CSV")
  .addOption(
    new Option("--sort <key>", "Sắp xếp theo: free | used | percent | alias").choices([
      "free",
      "used",
      "percent",
      "alias",
    ])
  )
  .option("--si", "Hiển thị theo hệ thập phân SI (1000) thay vì 1024")
  .action(handleCheck);

program
  .command("report")
  .description("Xuất báo cáo HTML tự chứa kèm biểu đồ tương tác và lọc theo nhóm")
  .option("-o, --out <path>", "Đường dẫn file HTML đầu ra", "gdc-report.html")
  .option("-a, --account <alias>", "Chỉ báo cáo 1 tài khoản theo alias/email")
  .option("-g, --group <groups>", "Lọc tài khoản theo nhóm")
  .addOption(
    new Option("--sort <key>", "Sắp xếp theo: free | used | percent | alias").choices([
      "free",
      "used",
      "percent",
      "alias",
    ])
  )
  .option("--si", "Hiển thị theo hệ thập phân SI (1000) thay vì 1024")
  .option("--title <text>", "Tiêu đề báo cáo HTML")
  .option("--open", "Mở báo cáo trên trình duyệt sau khi xuất")
  .action(handleReport);

program
  .command("tag <alias>")
  .description("Cập nhật nhãn gói, mục đích sử dụng, nhóm hoặc ngày hết hạn")
  .option("--plan <text>", "Nhãn gói cước")
  .option("--purpose <text>", "Mục đích sử dụng")
  .option("-g, --group <groups>", "Ghi đè danh sách nhóm (vd: work,ai-pro)")
  .option("--add-group <groups>", "Thêm nhóm vào tài khoản")
  .option("--remove-group <groups>", "Xóa bớt nhóm khỏi tài khoản")
  .option("--clear-groups", "Xóa toàn bộ nhóm của tài khoản")
  .option("--expires <YYYY-MM-DD>", "Ngày hết hạn / gia hạn")
  .option("--clear-plan", "Xóa nhãn gói thủ công để quay về tự động suy luận")
  .action(handleTag);

program
  .command("list")
  .description("Liệt kê các tài khoản đã lưu (offline)")
  .option("-g, --group <groups>", "Lọc danh sách theo nhóm")
  .action(handleList);

program
  .command("export")
  .description("Sao lưu cấu hình và tài khoản ra file JSON hoặc file mã hóa AES-256-GCM")
  .option("-o, --out <path>", "Đường dẫn file backup (dùng `-` để in ra stdout)")
  .option("-g, --group <groups>", "Chỉ export các tài khoản thuộc nhóm chỉ định")
  .option("--encrypted", "Mã hóa file backup bằng AES-256-GCM + scrypt")
  .option("--passphrase <text>", "Passphrase mã hóa (hoặc dùng biến GDC_PASSPHRASE)")
  .option("--passphrase-file <path>", "Đọc passphrase từ file (an toàn hơn --passphrase)")
  .action(handleExport);

program
  .command("import <file>")
  .description("Khôi phục hoặc gộp tài khoản từ file backup (hỗ trợ file đã mã hóa)")
  .option("--passphrase <text>", "Passphrase giải mã (hoặc dùng biến GDC_PASSPHRASE)")
  .option("--passphrase-file <path>", "Đọc passphrase giải mã từ file")
  .option("--replace", "Ghi đè toàn bộ danh sách hiện có thay vì gộp theo email")
  .option("--overwrite-auth", "Cho phép ghi đè cấu hình oauth/brokerUrl hiện có từ file backup")
  .action(handleImport);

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
