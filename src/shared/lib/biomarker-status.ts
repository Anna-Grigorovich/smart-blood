import type { BiomarkerStatus } from "@/shared/types";

export function computeStatus(
  value: number,
  referenceMin?: number | null,
  referenceMax?: number | null,
): BiomarkerStatus {
  const hasMin = typeof referenceMin === "number" && Number.isFinite(referenceMin);
  const hasMax = typeof referenceMax === "number" && Number.isFinite(referenceMax);

  if (!hasMin && !hasMax) return "unknown";
  if (hasMin && value < (referenceMin as number)) return "low";
  if (hasMax && value > (referenceMax as number)) return "high";
  return "normal";
}
