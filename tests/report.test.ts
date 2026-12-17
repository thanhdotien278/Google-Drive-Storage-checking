import { describe, expect, it } from "vitest";
import { resolveAccountPlan } from "../src/domain/plan-detector.js";
import { computeQuota } from "../src/domain/quota.js";
import { renderHtmlReport } from "../src/ui/report.js";
import type { AccountCheckResult } from "../src/ui/table.js";

const GIB = 1024 ** 3;
const TIB = 1024 ** 4;

describe("HTML report renderer", () => {
  it("generates self-contained interactive HTML with CSP, charts, sort option, Unlimited accounts, and XSS escaping", () => {
    const q1 = computeQuota({
      limit: String(2 * TIB),
      usage: String(1200 * GIB),
      usageInDrive: String(900 * GIB),
      usageInDriveTrash: String(50 * GIB),
    });
    const q2 = computeQuota({
      limit: String(15 * GIB),
      usage: String(14.5 * GIB),
      usageInDrive: String(12 * GIB),
      usageInDriveTrash: "0",
    });
    const qUnlim = computeQuota({
      usage: String(5 * TIB),
      usageInDrive: String(4 * TIB),
      usageInDriveTrash: "0",
    });

    const results: AccountCheckResult[] = [
      {
        ok: true,
        alias: "work-pro",
        email: "work@gmail.com",
        purpose: 'Team <script>alert("xss")</script>',
        groups: ["work", "ai-pro"],
        expiresAt: "2027-01-15",
        quota: q1,
        plan: resolveAccountPlan(q1.limitBytes, {
          manualPlan: "AI Pro",
          expectedLimitBytes: 2 * TIB,
        }),
      },
      {
        ok: true,
        alias: "old-tier",
        email: "old@gmail.com",
        groups: ["backup"],
        quota: q2,
        plan: resolveAccountPlan(q2.limitBytes, {
          manualPlan: "AI Pro",
          expectedLimitBytes: 2 * TIB,
        }),
      },
      {
        ok: true,
        alias: "unlim-corp",
        email: "unlim@corp.com",
        groups: ["work"],
        quota: qUnlim,
        plan: resolveAccountPlan(qUnlim.limitBytes),
      },
      {
        ok: false,
        alias: "revoked-acc",
        email: "revoked@gmail.com",
        groups: ["backup"],
        error: "invalid_grant",
      },
    ];

    const html = renderHtmlReport(results, {
      title: 'Storage <script>alert(1)</script> Report',
      si: true,
      groupFilter: "work",
      sort: "free",
      checkedAt: "2026-12-07T00:00:00.000Z",
    });

    expect(html).toContain("<!doctype html>");
    expect(html).toContain('http-equiv="Content-Security-Policy"');
    expect(html).not.toMatch(/<(?:script|link|img)[^>]+(?:src|href)=["']https?:\/\//i);
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).not.toContain('Team <script>alert("xss")</script>');
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain('id="donut-svg"');
    expect(html).toContain('id="bars-svg"');
    expect(html).toContain('id="group-pills"');
    expect(html).toContain("Drive (Active)");
    expect(html).toContain("SI (1000)");
    expect(html).toContain("work-pro");
    expect(html).toContain("unlim-corp");
    expect(html).toContain("invalid_grant");

    const dataMatch = html.match(
      /<script id="gdc-data" type="application\/json">([\s\S]*?)<\/script>/
    );
    expect(dataMatch).toBeTruthy();
    const embedded = JSON.parse(dataMatch![1]) as {
      sort: string;
      results: AccountCheckResult[];
    };
    expect(embedded.sort).toBe("free");
    expect(embedded.results).toHaveLength(4);

    const scriptMatch = html.match(
      /<script id="gdc-data" type="application\/json">[\s\S]*?<\/script>\s*<script>([\s\S]*?)<\/script>/
    );
    expect(scriptMatch).toBeTruthy();
    expect(() => new Function(scriptMatch![1])).not.toThrow();
  });
});
