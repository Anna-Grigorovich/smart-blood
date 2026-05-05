import type { Biomarker, BiomarkerStatus, BloodTest } from "@/shared/types";

export interface TrackedBiomarkerKey {
  name: string;
  unit: string;
}

export interface TrendableBiomarker extends TrackedBiomarkerKey {
  count: number;
  lastValue: number;
  lastStatus: BiomarkerStatus;
  lastDate: number;
}

export interface SeriesPoint {
  date: number;
  value: number;
  status: BiomarkerStatus;
  referenceMin?: number;
  referenceMax?: number;
  testId: string;
}

export interface BiomarkerSeries extends TrackedBiomarkerKey {
  points: SeriesPoint[];
  /** Reference range from the most-recent point (used to draw the band). */
  referenceMin?: number;
  referenceMax?: number;
}

const KEY_SEPARATOR = "\u0000"; // null character — biomarker names won't contain this

export function trackedKey(b: TrackedBiomarkerKey): string {
  return `${b.name}${KEY_SEPARATOR}${b.unit}`;
}

export function parseTrackedKey(key: string): TrackedBiomarkerKey {
  const [name, unit = ""] = key.split(KEY_SEPARATOR);
  return { name, unit };
}

function dateOf(test: BloodTest): number {
  return test.testDate ?? test.uploadedAt;
}

interface BiomarkerWithDate {
  biomarker: Biomarker;
  date: number;
}

/**
 * Returns biomarkers (grouped by name+unit) that appear in 2 or more tests.
 * Single-point biomarkers can't form a trend so we filter them out.
 */
export function computeTrendableBiomarkers(
  tests: BloodTest[],
  biomarkers: Biomarker[],
): TrendableBiomarker[] {
  const testById = new Map(tests.map((t) => [t.id, t]));

  const groups = new Map<string, BiomarkerWithDate[]>();
  for (const b of biomarkers) {
    const test = testById.get(b.testId);
    if (!test) continue;
    const key = trackedKey(b);
    const arr = groups.get(key) ?? [];
    arr.push({ biomarker: b, date: dateOf(test) });
    groups.set(key, arr);
  }

  const result: TrendableBiomarker[] = [];
  for (const arr of groups.values()) {
    if (arr.length < 2) continue;
    arr.sort((a, b) => a.date - b.date);
    const last = arr[arr.length - 1];
    result.push({
      name: last.biomarker.name,
      unit: last.biomarker.unit,
      count: arr.length,
      lastValue: last.biomarker.value,
      lastStatus: last.biomarker.status,
      lastDate: last.date,
    });
  }

  // Sort: out-of-range biomarkers first (they're more interesting), then by name.
  const statusRank: Record<BiomarkerStatus, number> = {
    high: 0,
    low: 1,
    normal: 2,
    unknown: 3,
  };
  result.sort((a, b) => {
    const rankDiff = statusRank[a.lastStatus] - statusRank[b.lastStatus];
    if (rankDiff !== 0) return rankDiff;
    return a.name.localeCompare(b.name);
  });

  return result;
}

/**
 * Returns the time-series for one biomarker (name+unit), sorted ascending by date.
 */
export function computeBiomarkerSeries(
  tests: BloodTest[],
  biomarkers: Biomarker[],
  name: string,
  unit: string,
): BiomarkerSeries {
  const testById = new Map(tests.map((t) => [t.id, t]));
  const points: SeriesPoint[] = [];

  for (const b of biomarkers) {
    if (b.name !== name || b.unit !== unit) continue;
    const test = testById.get(b.testId);
    if (!test) continue;
    points.push({
      date: dateOf(test),
      value: b.value,
      status: b.status,
      referenceMin: b.referenceMin,
      referenceMax: b.referenceMax,
      testId: b.testId,
    });
  }

  points.sort((a, b) => a.date - b.date);

  const last = points[points.length - 1];
  return {
    name,
    unit,
    points,
    referenceMin: last?.referenceMin,
    referenceMax: last?.referenceMax,
  };
}
