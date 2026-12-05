import { describe, expect, it } from "vitest";
import {
  DEFAULT_WARN_THRESHOLD,
  evaluateCheckExitCode,
  hasWarningUsage,
  parsePercent,
  parseWatchSeconds,
} from "../src/domain/check-policy.js";

function usage(percent: number | null, ok = true) {
  return { ok, quota: { usagePercent: percent } };
}

describe("check threshold policy", () => {
  it("uses 80 percent by default and fails only when warning failure is enabled", () => {
    const results = [usage(95)];

    expect(DEFAULT_WARN_THRESHOLD).toBe(80);
    expect(evaluateCheckExitCode(results, { failOnWarning: false })).toBe(0);
    expect(evaluateCheckExitCode(results, { failOnWarning: true })).toBe(1);
  });

  it("fails when any account reaches the configured threshold", () => {
    const results = [usage(42), usage(75.5)];

    expect(hasWarningUsage(results, 75.5)).toBe(true);
    expect(evaluateCheckExitCode(results, {
      failOnWarning: true,
      warnThreshold: 75.5,
    })).toBe(1);
    expect(evaluateCheckExitCode(results, {
      failOnWarning: true,
      warnThreshold: 76,
    })).toBe(0);
  });

  it("ignores unlimited and failed accounts when evaluating usage thresholds", () => {
    const results = [usage(null), usage(99, false)];

    expect(hasWarningUsage(results, 80)).toBe(false);
    expect(evaluateCheckExitCode(results, { failOnWarning: true })).toBe(0);
  });

  it("preserves the existing all-accounts-failed exit behavior", () => {
    expect(evaluateCheckExitCode([], { failOnWarning: true })).toBe(0);
    expect(evaluateCheckExitCode([usage(1, false)], {
      failOnWarning: false,
    })).toBe(1);
    expect(evaluateCheckExitCode([usage(1, false), usage(1, false)], {
      failOnWarning: false,
    })).toBe(1);
    expect(evaluateCheckExitCode([usage(1, false), usage(50)], {
      failOnWarning: false,
    })).toBe(0);
  });
});

describe("check option parsing", () => {
  it("accepts percentages from 0 through 100", () => {
    expect(parsePercent("0")).toBe(0);
    expect(parsePercent("87.5")).toBe(87.5);
    expect(parsePercent("100")).toBe(100);
    expect(() => parsePercent("-1")).toThrow("between 0 and 100");
    expect(() => parsePercent("101")).toThrow("between 0 and 100");
    expect(() => parsePercent("nope")).toThrow("between 0 and 100");
  });

  it("accepts positive watch intervals", () => {
    expect(parseWatchSeconds("1")).toBe(1);
    expect(parseWatchSeconds("2.5")).toBe(2.5);
    expect(() => parseWatchSeconds("0")).toThrow("greater than zero");
    expect(() => parseWatchSeconds("abc")).toThrow("greater than zero");
  });
});
