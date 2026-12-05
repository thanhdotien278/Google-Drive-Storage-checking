export interface RawStorageQuota {
  limit?: string;
  usage?: string;
  usageInDrive?: string;
  usageInDriveTrash?: string;
}

export type QuotaStatus = "ok" | "warning" | "critical" | "unlimited";

export interface QuotaMetrics {
  limitBytes: number | null;
  usageBytes: number;
  usageInDriveBytes: number;
  usageInDriveTrashBytes: number;
  otherUsageBytes: number;
  freeBytes: number | null;
  usagePercent: number | null;
  status: QuotaStatus;
}

function parseBytes(value?: string): number {
  if (!value) return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/**
 * Compute normalized storage metrics from Google Drive API v3 storageQuota fields.
 * Note: Drive API's `usageInDrive` already includes `usageInDriveTrash`.
 */
export function computeQuota(raw: RawStorageQuota): QuotaMetrics {
  const usageBytes = parseBytes(raw.usage);
  const usageInDriveBytes = parseBytes(raw.usageInDrive);
  const usageInDriveTrashBytes = parseBytes(raw.usageInDriveTrash);
  const otherUsageBytes = Math.max(0, usageBytes - usageInDriveBytes);

  const rawLimit = parseBytes(raw.limit);
  if (rawLimit <= 0) {
    return {
      limitBytes: null,
      usageBytes,
      usageInDriveBytes,
      usageInDriveTrashBytes,
      otherUsageBytes,
      freeBytes: null,
      usagePercent: null,
      status: "unlimited",
    };
  }

  const freeBytes = Math.max(0, rawLimit - usageBytes);
  const usagePercent = (usageBytes / rawLimit) * 100;
  const status: QuotaStatus =
    usagePercent >= 95 ? "critical" : usagePercent >= 80 ? "warning" : "ok";

  return {
    limitBytes: rawLimit,
    usageBytes,
    usageInDriveBytes,
    usageInDriveTrashBytes,
    otherUsageBytes,
    freeBytes,
    usagePercent,
    status,
  };
}

const UNITS = ["B", "KB", "MB", "GB", "TB", "PB"] as const;

/**
 * Format byte count into human-readable storage string.
 * Google Drive API reports capacities in binary multiples (e.g. 15 * 1024^3 = 16106127360 for "15 GB"),
 * so base 1024 is used by default to match Google One's displayed tier numbers.
 */
export function formatBytes(
  bytes: number | null,
  options?: { si?: boolean }
): string {
  if (bytes === null) return "Unlimited";
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";

  const base = options?.si ? 1000 : 1024;
  let value = bytes;
  let unitIndex = 0;

  while (value >= base && unitIndex < UNITS.length - 1) {
    value /= base;
    unitIndex += 1;
  }

  if (unitIndex === 0) {
    return `${Math.round(value)} B`;
  }

  const decimals = value >= 100 ? 0 : value >= 10 ? 1 : 2;
  const formatted = Number(value.toFixed(decimals)).toString();
  return `${formatted} ${UNITS[unitIndex]}`;
}
