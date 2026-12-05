export const DEFAULT_WARN_THRESHOLD = 80;
export const DEFAULT_WATCH_SECONDS = 60;

export interface UsageResult {
  ok: boolean;
  quota?: {
    usagePercent: number | null;
  };
}

export interface CheckExitOptions {
  failOnWarning?: boolean;
  warnThreshold?: number;
}

export function hasWarningUsage(
  results: readonly UsageResult[],
  warnThreshold = DEFAULT_WARN_THRESHOLD
): boolean {
  return results.some((result) => {
    const percent = result.quota?.usagePercent;
    return result.ok && percent !== null && percent !== undefined && percent >= warnThreshold;
  });
}

export function evaluateCheckExitCode(
  results: readonly UsageResult[],
  options: CheckExitOptions = {}
): number {
  if (results.length > 0 && results.every((result) => !result.ok)) {
    return 1;
  }
  if (
    options.failOnWarning &&
    hasWarningUsage(results, options.warnThreshold)
  ) {
    return 1;
  }
  return 0;
}

export function parsePercent(value: string): number {
  const percent = Number(value);
  if (value.trim() === "" || !Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new Error("Warning threshold must be a number between 0 and 100.");
  }
  return percent;
}

export function parseWatchSeconds(value: string): number {
  const seconds = Number(value);
  if (value.trim() === "" || !Number.isFinite(seconds) || seconds <= 0) {
    throw new Error("Watch interval must be a number greater than zero seconds.");
  }
  return seconds;
}
