import type { ResolvedPlan } from "../domain/plan-detector.js";
import { formatBytes, type QuotaMetrics, type QuotaStatus } from "../domain/quota.js";
import type { AccountRecord } from "../storage/store.js";

export interface AccountCheckSuccess {
  ok: true;
  alias: string;
  email: string;
  displayName?: string;
  purpose?: string;
  groups?: string[];
  expiresAt?: string;
  quota: QuotaMetrics;
  plan: ResolvedPlan;
}

export interface AccountCheckFailure {
  ok: false;
  alias: string;
  email: string;
  purpose?: string;
  groups?: string[];
  expiresAt?: string;
  error: string;
}

export type AccountCheckResult = AccountCheckSuccess | AccountCheckFailure;

const ANSI_REGEX = /\x1B\[[0-9;]*m/g;
const OSC_SEQUENCE_REGEX = /\x1B\][^\x07\x1B]*(?:\x07|\x1B\\)/g;
const CSI_SEQUENCE_REGEX = /\x1B\[[0-?]*[ -/]*[@-~]/g;
const ESC_TWO_BYTE_REGEX = /\x1B[@-Z\\-_]/g;
const CONTROL_CHAR_REGEX = /[\x00-\x1F\x7F-\x9F]/g;

export function sanitizeTerminalText(text: string): string {
  return text
    .replace(OSC_SEQUENCE_REGEX, "")
    .replace(CSI_SEQUENCE_REGEX, "")
    .replace(ESC_TWO_BYTE_REGEX, "")
    .replace(CONTROL_CHAR_REGEX, " ");
}

export function stripAnsi(text: string): string {
  return text.replace(ANSI_REGEX, "");
}

function visibleLength(text: string): number {
  return stripAnsi(text).length;
}

function padRight(text: string, width: number): string {
  const diff = width - visibleLength(text);
  return diff > 0 ? text + " ".repeat(diff) : text;
}

function padLeft(text: string, width: number): string {
  const diff = width - visibleLength(text);
  return diff > 0 ? " ".repeat(diff) + text : text;
}

export function defaultUseColor(): boolean {
  return Boolean(process.stdout.isTTY) && !("NO_COLOR" in process.env);
}

function colorize(text: string, code: string, useColor: boolean): string {
  return useColor ? `\x1b[${code}m${text}\x1b[0m` : text;
}

export function renderProgressBar(
  percent: number | null,
  status: QuotaStatus,
  useColor = false
): string {
  if (percent === null) {
    return colorize("Unlimited", "36", useColor);
  }

  const clamped = Math.max(0, Math.min(100, percent));
  const filled = Math.round((clamped / 100) * 10);
  const bar = `[${"█".repeat(filled)}${"░".repeat(10 - filled)}] ${clamped.toFixed(1)}%`;

  if (status === "critical") {
    return colorize(`${bar} ❗`, "31", useColor);
  }
  if (status === "warning") {
    return colorize(`${bar} ⚠`, "33", useColor);
  }
  return colorize(bar, "32", useColor);
}

interface ColumnDef {
  header: string;
  align?: "left" | "right";
}

function renderGrid(
  columns: ColumnDef[],
  rows: string[][],
  useColor: boolean
): string {
  const widths = columns.map((col, idx) => {
    const cellMax = rows.reduce(
      (max, row) => Math.max(max, visibleLength(row[idx] ?? "")),
      0
    );
    return Math.max(visibleLength(col.header), cellMax);
  });

  const formatRow = (cells: string[]): string =>
    columns
      .map((col, idx) => {
        const cell = cells[idx] ?? "";
        return col.align === "right"
          ? padLeft(cell, widths[idx])
          : padRight(cell, widths[idx]);
      })
      .join("  ")
      .trimEnd();

  const headerLine = colorize(
    formatRow(columns.map((c) => c.header)),
    "1",
    useColor
  );
  const sepLine = colorize(
    widths.map((w) => "─".repeat(w)).join("  "),
    "90",
    useColor
  );
  const bodyLines = rows.map(formatRow);

  return [headerLine, sepLine, ...bodyLines].join("\n");
}

function formatPlanCell(result: AccountCheckSuccess, useColor: boolean): string {
  const text = sanitizeTerminalText(result.plan.displayPlan);
  if (result.plan.change === "downgraded") {
    return colorize(text, "31", useColor);
  }
  if (result.plan.change === "upgraded") {
    return colorize(text, "36", useColor);
  }
  return text;
}

export function renderCheckTable(
  results: AccountCheckResult[],
  options?: { details?: boolean; si?: boolean; useColor?: boolean }
): string {
  const details = options?.details ?? false;
  const si = options?.si ?? false;
  const useColor = options?.useColor ?? defaultUseColor();

  if (results.length === 0) {
    return "Chưa có tài khoản nào được cấu hình. Hãy chạy `gdc add` để thêm tài khoản.";
  }

  const showGroups = results.some((r) => Boolean(r.groups?.length));

  const columns: ColumnDef[] = [
    { header: "Alias" },
    { header: "Email" },
    { header: "Purpose" },
    ...(showGroups ? [{ header: "Groups" }] : []),
    { header: "Plan / Status" },
    { header: "Used", align: "right" },
    { header: "Free", align: "right" },
    { header: "Total", align: "right" },
    { header: "Usage" },
  ];

  if (details) {
    columns.push(
      { header: "Drive", align: "right" },
      { header: "Gmail+Photos", align: "right" },
      { header: "Trash", align: "right" }
    );
  }

  const rows: string[][] = results.map((res) => {
    const groupsCell = res.groups?.length
      ? res.groups.map((g) => sanitizeTerminalText(g)).join(", ")
      : "-";
    const safeAlias = sanitizeTerminalText(res.alias);
    const safeEmail = sanitizeTerminalText(res.email);
    const safePurpose = res.purpose ? sanitizeTerminalText(res.purpose) : "-";
    if (!res.ok) {
      const safeError = sanitizeTerminalText(res.error);
      const base = [
        safeAlias,
        safeEmail,
        safePurpose,
        ...(showGroups ? [groupsCell] : []),
        colorize(`ERROR: ${safeError}`, "31", useColor),
        "-",
        "-",
        "-",
        colorize("FAILED", "31", useColor),
      ];
      if (details) {
        base.push("-", "-", "-");
      }
      return base;
    }

    const base = [
      safeAlias,
      safeEmail,
      safePurpose,
      ...(showGroups ? [groupsCell] : []),
      formatPlanCell(res, useColor),
      formatBytes(res.quota.usageBytes, { si }),
      formatBytes(res.quota.freeBytes, { si }),
      formatBytes(res.quota.limitBytes, { si }),
      renderProgressBar(res.quota.usagePercent, res.quota.status, useColor),
    ];

    if (details) {
      base.push(
        formatBytes(res.quota.usageInDriveBytes, { si }),
        formatBytes(res.quota.otherUsageBytes, { si }),
        formatBytes(res.quota.usageInDriveTrashBytes, { si })
      );
    }

    return base;
  });

  const okResults = results.filter((r): r is AccountCheckSuccess => r.ok);
  const totalUsed = okResults.reduce((sum, r) => sum + r.quota.usageBytes, 0);
  const hasUnlimited = okResults.some((r) => r.quota.limitBytes === null);
  const totalFree = okResults.reduce(
    (sum, r) => sum + (r.quota.freeBytes ?? 0),
    0
  );
  const totalLimit = okResults.reduce(
    (sum, r) => sum + (r.quota.limitBytes ?? 0),
    0
  );

  const summaryParts = [
    `Totals: ${okResults.length}/${results.length} accounts`,
    `Used: ${formatBytes(totalUsed, { si })}`,
    `Free: ${formatBytes(totalFree, { si })}${hasUnlimited ? "+" : ""}`,
    `Capacity: ${formatBytes(totalLimit, { si })}${hasUnlimited ? "+Unlimited" : ""}`,
  ];

  const table = renderGrid(columns, rows, useColor);
  const footer = colorize(summaryParts.join(" | "), "1", useColor);
  return `${table}\n\n${footer}`;
}

export function renderAccountsTable(
  accounts: AccountRecord[],
  options?: { useColor?: boolean }
): string {
  const useColor = options?.useColor ?? defaultUseColor();
  if (accounts.length === 0) {
    return "Chưa có tài khoản nào được lưu. Chạy `gdc add` để bắt đầu.";
  }

  const columns: ColumnDef[] = [
    { header: "Alias" },
    { header: "Email" },
    { header: "Purpose" },
    { header: "Groups" },
    { header: "Plan Tag" },
    { header: "Expires" },
  ];

  const rows = accounts.map((acc) => [
    sanitizeTerminalText(acc.alias),
    sanitizeTerminalText(acc.email),
    acc.purpose ? sanitizeTerminalText(acc.purpose) : "-",
    acc.groups?.length
      ? acc.groups.map((g) => sanitizeTerminalText(g)).join(", ")
      : "-",
    acc.manualPlan ? sanitizeTerminalText(acc.manualPlan) : "(auto)",
    acc.expiresAt ? sanitizeTerminalText(acc.expiresAt) : "-",
  ]);

  return renderGrid(columns, rows, useColor);
}

function escapeCsvCell(value: string): string {
  const safe =
    (/^[\s]*[=+\-@\t\r]/.test(value) || /^[\t\r\n]/.test(value)) &&
    !/^-?\d+(\.\d+)?$/.test(value)
      ? `'${value}`
      : value;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function renderCsv(
  results: AccountCheckResult[],
  options?: { si?: boolean }
): string {
  const si = options?.si ?? false;
  const headers = [
    "alias",
    "email",
    "purpose",
    "plan",
    "status",
    "used_bytes",
    "free_bytes",
    "limit_bytes",
    "usage_percent",
    "used_human",
    "free_human",
    "limit_human",
    "drive_bytes",
    "other_bytes",
    "trash_bytes",
    "error",
    "groups",
  ];

  const lines = [headers.join(",")];

  for (const res of results) {
    const groupsCell = res.groups?.join("|") ?? "";
    if (!res.ok) {
      lines.push(
        [
          res.alias,
          res.email,
          res.purpose ?? "",
          "",
          "error",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          res.error,
          groupsCell,
        ]
          .map(escapeCsvCell)
          .join(",")
      );
      continue;
    }

    lines.push(
      [
        res.alias,
        res.email,
        res.purpose ?? "",
        res.plan.displayPlan,
        res.quota.status,
        String(res.quota.usageBytes),
        res.quota.freeBytes === null ? "" : String(res.quota.freeBytes),
        res.quota.limitBytes === null ? "" : String(res.quota.limitBytes),
        res.quota.usagePercent === null
          ? ""
          : res.quota.usagePercent.toFixed(2),
        formatBytes(res.quota.usageBytes, { si }),
        formatBytes(res.quota.freeBytes, { si }),
        formatBytes(res.quota.limitBytes, { si }),
        String(res.quota.usageInDriveBytes),
        String(res.quota.otherUsageBytes),
        String(res.quota.usageInDriveTrashBytes),
        "",
        groupsCell,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  return lines.join("\n");
}

export function renderJson(results: AccountCheckResult[]): string {
  return JSON.stringify(
    {
      checkedAt: new Date().toISOString(),
      accounts: results,
    },
    null,
    2
  );
}
