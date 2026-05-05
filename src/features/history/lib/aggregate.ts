import type { Biomarker, BloodTest } from "@/shared/types";
import type { BiomarkerBreakdown } from "@/features/history/components/test-card";

export function buildBreakdownMap(
  biomarkers: Biomarker[],
): Map<string, BiomarkerBreakdown> {
  const map = new Map<string, BiomarkerBreakdown>();
  for (const b of biomarkers) {
    const current =
      map.get(b.testId) ??
      ({ total: 0, normal: 0, high: 0, low: 0, unknown: 0 } as BiomarkerBreakdown);
    current.total += 1;
    current[b.status] += 1;
    map.set(b.testId, current);
  }
  return map;
}

export interface HistoryStats {
  testCount: number;
  biomarkerCount: number;
  latestDate: number | null;
}

export function computeHistoryStats(
  tests: BloodTest[],
  biomarkers: Biomarker[],
): HistoryStats {
  let latestDate: number | null = null;
  for (const t of tests) {
    const candidate = t.testDate ?? t.uploadedAt;
    if (latestDate === null || candidate > latestDate) latestDate = candidate;
  }
  return {
    testCount: tests.length,
    biomarkerCount: biomarkers.length,
    latestDate,
  };
}

export function sortTests(
  tests: BloodTest[],
  order: "newest" | "oldest",
): BloodTest[] {
  const sorted = [...tests].sort((a, b) => {
    const aDate = a.testDate ?? a.uploadedAt;
    const bDate = b.testDate ?? b.uploadedAt;
    return bDate - aDate;
  });
  return order === "newest" ? sorted : sorted.reverse();
}
