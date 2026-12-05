import { describe, expect, it } from "vitest";
import { computeQuota, formatBytes } from "../src/domain/quota.js";

const GIB = 1024 ** 3;
const TIB = 1024 ** 4;

describe("computeQuota", () => {
  it("computes normal quota metrics and Gmail+Photos remainder", () => {
    const metrics = computeQuota({
      limit: String(15 * GIB),
      usage: String(6 * GIB),
      usageInDrive: String(4 * GIB),
      usageInDriveTrash: String(1 * GIB),
    });

    expect(metrics.limitBytes).toBe(15 * GIB);
    expect(metrics.usageBytes).toBe(6 * GIB);
    expect(metrics.usageInDriveBytes).toBe(4 * GIB);
    expect(metrics.usageInDriveTrashBytes).toBe(1 * GIB);
    expect(metrics.otherUsageBytes).toBe(2 * GIB);
    expect(metrics.freeBytes).toBe(9 * GIB);
    expect(metrics.usagePercent).toBeCloseTo(40, 5);
    expect(metrics.status).toBe("ok");
  });

  it("flags warning at >=80% and critical at >=95%", () => {
    const warning = computeQuota({
      limit: "1000",
      usage: "800",
    });
    expect(warning.status).toBe("warning");

    const critical = computeQuota({
      limit: "1000",
      usage: "950",
    });
    expect(critical.status).toBe("critical");
  });

  it("handles unlimited accounts with omitted limit", () => {
    const unlimited = computeQuota({
      usage: String(2 * TIB),
      usageInDrive: String(1 * TIB),
      usageInDriveTrash: "0",
    });

    expect(unlimited.limitBytes).toBeNull();
    expect(unlimited.freeBytes).toBeNull();
    expect(unlimited.usagePercent).toBeNull();
    expect(unlimited.status).toBe("unlimited");
    expect(unlimited.otherUsageBytes).toBe(1 * TIB);
  });
});

describe("formatBytes", () => {
  it("formats Google binary capacities cleanly as GB/TB by default", () => {
    expect(formatBytes(null)).toBe("Unlimited");
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(15 * GIB)).toBe("15 GB");
    expect(formatBytes(2 * TIB)).toBe("2 TB");
    expect(formatBytes(512 * 1024 ** 2)).toBe("512 MB");
  });

  it("supports decimal SI units when si=true", () => {
    expect(formatBytes(15 * 1000 ** 3, { si: true })).toBe("15 GB");
  });
});
