import { describe, expect, it } from "vitest";
import { resolveAccountPlan } from "../src/domain/plan-detector.js";
import { computeQuota } from "../src/domain/quota.js";
import {
  type AccountCheckResult,
  renderAccountsTable,
  renderCheckTable,
  renderCsv,
  renderJson,
} from "../src/ui/table.js";

const GIB = 1024 ** 3;
const TIB = 1024 ** 4;

function buildSampleResults(): AccountCheckResult[] {
  const q1 = computeQuota({
    limit: String(2 * TIB),
    usage: String(1 * TIB),
    usageInDrive: String(700 * GIB),
    usageInDriveTrash: String(10 * GIB),
  });
  const q2 = computeQuota({
    limit: String(15 * GIB),
    usage: String(13 * GIB),
    usageInDrive: String(10 * GIB),
    usageInDriveTrash: "0",
  });

  return [
    {
      ok: true,
      alias: "personal",
      email: "me@gmail.com",
      purpose: "Cá nhân",
      quota: q1,
      plan: resolveAccountPlan(q1.limitBytes, {
        manualPlan: "AI Pro",
        expectedLimitBytes: 2 * TIB,
      }),
    },
    {
      ok: true,
      alias: "old-pro",
      email: "alt@gmail.com",
      purpose: "Phụ",
      quota: q2,
      plan: resolveAccountPlan(q2.limitBytes, {
        manualPlan: "AI Pro",
        expectedLimitBytes: 2 * TIB,
      }),
    },
    {
      ok: false,
      alias: "broken",
      email: "broken@gmail.com",
      purpose: "Test",
      error: "invalid_grant",
    },
  ];
}

describe("UI renderers", () => {
  it("renders aligned check table with totals and optional details", () => {
    const results = buildSampleResults();
    const output = renderCheckTable(results, { details: true, useColor: false });

    expect(output).toContain("personal");
    expect(output).not.toContain("Groups");
    expect(output).toContain("AI Pro (2 TB)");
    expect(output).toContain("Free (15 GB) ⬇ was AI Pro");
    expect(output).toContain("ERROR: invalid_grant");
    expect(output).toContain("Gmail+Photos");
    expect(output).toContain("Totals: 2/3 accounts");
  });

  it("renders valid CSV and JSON outputs", () => {
    const results = buildSampleResults();

    const csv = renderCsv(results);
    const lines = csv.split("\n");
    expect(lines).toHaveLength(4);
    expect(lines[0]).toContain("alias,email,purpose,plan,status");
    expect(lines[3]).toContain("broken,broken@gmail.com,Test,,error");

    const parsed = JSON.parse(renderJson(results)) as {
      checkedAt: string;
      accounts: AccountCheckResult[];
    };
    expect(parsed.accounts).toHaveLength(3);
    expect(parsed.checkedAt).toBeTruthy();
  });

  it("guides users to run gdc add when no accounts are configured", () => {
    expect(renderCheckTable([])).toContain("gdc add");
    expect(renderAccountsTable([])).toContain("gdc add");
  });

  it("renders Groups column in accounts, check tables, and CSV when present and neutralizes formula injection", () => {
    const results = buildSampleResults().map((r, idx) =>
      idx === 0
        ? { ...r, purpose: "=CMD('calc')", groups: ["work", "ai-pro"] }
        : idx === 2
          ? { ...r, groups: ["backup"] }
          : r
    );
    const checkOut = renderCheckTable(results, { useColor: false });
    expect(checkOut).toContain("Groups");
    expect(checkOut).toContain("work, ai-pro");
    expect(checkOut).toContain("backup");
    expect(checkOut).toContain("ERROR: invalid_grant");

    const csvOut = renderCsv(results);
    const csvLines = csvOut.split("\n");
    const headerCount = csvLines[0].split(",").length;
    expect(csvLines[0].endsWith(",groups")).toBe(true);
    expect(csvLines[1]).toContain("'=CMD('calc')");
    expect(csvLines[1].endsWith(",work|ai-pro")).toBe(true);
    expect(csvLines[3].split(",")).toHaveLength(headerCount);
    expect(csvLines[3].endsWith(",backup")).toBe(true);

    const accountsOut = renderAccountsTable(
      [
        {
          alias: "personal",
          email: "me@gmail.com",
          groups: ["work", "ai-pro"],
          refreshToken: "1//rt",
          addedAt: "2026-12-05T00:00:00.000Z",
          updatedAt: "2026-12-05T00:00:00.000Z",
        },
      ],
      { useColor: false }
    );
    expect(accountsOut).toContain("Groups");
    expect(accountsOut).toContain("work, ai-pro");
  });

  it("strips ANSI/OSC terminal escape sequences and neutralizes leading-whitespace CSV formulas", () => {
    const injected: AccountCheckResult[] = [
      {
        ok: false,
        alias: "evil\x1b]52;c;YWRtaW4=\x07",
        email: "evil@gmail.com",
        purpose: " \x1b[31mred\x1b[0m",
        error: "bad\r\n\x1b[2Jfake",
      },
      {
        ok: true,
        alias: "space-formula",
        email: "sf@gmail.com",
        purpose: " =HYPERLINK(\"http://evil\",\"click\")",
        quota: computeQuota({ limit: String(15 * GIB), usage: String(1 * GIB) }),
        plan: resolveAccountPlan(15 * GIB),
      },
    ];

    const tableOut = renderCheckTable(injected, { useColor: false });
    expect(tableOut).not.toContain("\x1b]");
    expect(tableOut).not.toContain("\x1b[2J");
    expect(tableOut).not.toContain("\x1b[31m");

    const csvOut = renderCsv(injected);
    expect(csvOut).toContain("' =HYPERLINK");
  });
});
