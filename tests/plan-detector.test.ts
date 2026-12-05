import { describe, expect, it } from "vitest";
import {
  inferPlanFromLimit,
  resolveAccountPlan,
} from "../src/domain/plan-detector.js";

const GIB = 1024 ** 3;
const TIB = 1024 ** 4;

describe("inferPlanFromLimit", () => {
  it("maps standard Google Drive and AI plan storage tiers", () => {
    expect(inferPlanFromLimit(null)).toBe("Unlimited / Workspace");
    expect(inferPlanFromLimit(15 * GIB)).toBe("Free (15 GB)");
    expect(inferPlanFromLimit(100 * GIB)).toBe("Google One Basic (100 GB)");
    expect(inferPlanFromLimit(200 * GIB)).toBe(
      "Google One / AI Plus (200 GB)"
    );
    expect(inferPlanFromLimit(400 * GIB)).toBe("Google AI Plus (400 GB)");
    expect(inferPlanFromLimit(2 * TIB)).toBe("Google One / AI Pro (2 TB)");
    expect(inferPlanFromLimit(5 * TIB)).toBe("Google AI Pro (5 TB)");
    expect(inferPlanFromLimit(10 * TIB)).toBe("Google One / AI Pro (10 TB)");
    expect(inferPlanFromLimit(20 * TIB)).toBe("Google AI Ultra 5x (20 TB)");
    expect(inferPlanFromLimit(30 * TIB)).toBe("Google AI Ultra 20x (30 TB)");
  });

  it("falls back to Custom for non-standard quota limits", () => {
    expect(inferPlanFromLimit(50 * GIB)).toBe("Custom (50 GB)");
  });
});

describe("resolveAccountPlan", () => {
  it("uses manual plan without duplicating capacity unit", () => {
    const res1 = resolveAccountPlan(2 * TIB, {
      manualPlan: "AI Pro",
      expectedLimitBytes: 2 * TIB,
    });
    expect(res1.change).toBe("unchanged");
    expect(res1.displayPlan).toBe("AI Pro (2 TB)");

    const res2 = resolveAccountPlan(2 * TIB, {
      manualPlan: "AI Pro 2 TB",
      expectedLimitBytes: 2 * TIB,
    });
    expect(res2.displayPlan).toBe("AI Pro 2 TB");
  });

  it("detects downgrade when live limit drops below expectedLimitBytes", () => {
    const res = resolveAccountPlan(15 * GIB, {
      manualPlan: "AI Pro",
      expectedLimitBytes: 2 * TIB,
    });

    expect(res.change).toBe("downgraded");
    expect(res.displayPlan).toBe("Free (15 GB) ⬇ was AI Pro");
  });

  it("detects upgrade when live limit increases above expectedLimitBytes", () => {
    const res = resolveAccountPlan(20 * TIB, {
      manualPlan: "AI Pro",
      expectedLimitBytes: 2 * TIB,
    });

    expect(res.change).toBe("upgraded");
    expect(res.displayPlan).toBe("Google AI Ultra 5x (20 TB) ⬆ was AI Pro");
  });
});
