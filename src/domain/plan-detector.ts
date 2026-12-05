import { formatBytes } from "./quota.js";

const GIB = 1024 ** 3;

const KNOWN_TIERS: ReadonlyArray<{ gb: number; label: string }> = [
  { gb: 15, label: "Free (15 GB)" },
  { gb: 100, label: "Google One Basic (100 GB)" },
  { gb: 200, label: "Google One / AI Plus (200 GB)" },
  { gb: 400, label: "Google AI Plus (400 GB)" },
  { gb: 2048, label: "Google One / AI Pro (2 TB)" },
  { gb: 5120, label: "Google AI Pro (5 TB)" },
  { gb: 10240, label: "Google One / AI Pro (10 TB)" },
  { gb: 20480, label: "Google AI Ultra 5x (20 TB)" },
  { gb: 30720, label: "Google AI Ultra 20x (30 TB)" },
];

export type PlanChange = "unchanged" | "upgraded" | "downgraded";

export interface ResolvedPlan {
  inferredPlan: string;
  displayPlan: string;
  change: PlanChange;
}

/**
 * Infer Google One / Google AI plan tier from storageQuota.limit bytes within ±5% tolerance.
 */
export function inferPlanFromLimit(limitBytes: number | null): string {
  if (limitBytes === null || limitBytes <= 0) {
    return "Unlimited / Workspace";
  }

  const gb = limitBytes / GIB;
  for (const tier of KNOWN_TIERS) {
    if (gb >= tier.gb * 0.95 && gb <= tier.gb * 1.05) {
      return tier.label;
    }
  }

  return `Custom (${formatBytes(limitBytes)})`;
}

function hasCapacityUnit(text: string): boolean {
  return /\b\d+(\.\d+)?\s*(GB|TB|MB|PB)\b/i.test(text);
}

/**
 * Combine inferred plan from live quota with user-tagged metadata and detect tier upgrades/downgrades.
 */
export function resolveAccountPlan(
  limitBytes: number | null,
  meta: { manualPlan?: string; expectedLimitBytes?: number } = {}
): ResolvedPlan {
  const inferredPlan = inferPlanFromLimit(limitBytes);
  let change: PlanChange = "unchanged";

  if (
    typeof meta.expectedLimitBytes === "number" &&
    meta.expectedLimitBytes > 0 &&
    typeof limitBytes === "number" &&
    limitBytes > 0
  ) {
    if (limitBytes < meta.expectedLimitBytes * 0.95) {
      change = "downgraded";
    } else if (limitBytes > meta.expectedLimitBytes * 1.05) {
      change = "upgraded";
    }
  }

  const previousLabel =
    meta.manualPlan ??
    (meta.expectedLimitBytes ? formatBytes(meta.expectedLimitBytes) : "");

  if (change === "downgraded") {
    return {
      inferredPlan,
      displayPlan: `${inferredPlan} ⬇ was ${previousLabel}`,
      change,
    };
  }

  if (change === "upgraded") {
    return {
      inferredPlan,
      displayPlan: `${inferredPlan} ⬆ was ${previousLabel}`,
      change,
    };
  }

  if (meta.manualPlan) {
    const displayPlan =
      limitBytes === null
        ? `${meta.manualPlan} (Unlimited)`
        : hasCapacityUnit(meta.manualPlan)
          ? meta.manualPlan
          : `${meta.manualPlan} (${formatBytes(limitBytes)})`;
    return {
      inferredPlan,
      displayPlan,
      change,
    };
  }

  return {
    inferredPlan,
    displayPlan: inferredPlan,
    change,
  };
}
