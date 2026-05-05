import { describe, expect, it } from "vitest";
import {
  buildBreakdownMap,
  computeHistoryStats,
  sortTests,
} from "@/features/history/lib/aggregate";
import type { Biomarker, BloodTest } from "@/shared/types";

const makeTest = (overrides: Partial<BloodTest> & Pick<BloodTest, "id">): BloodTest => ({
  uploadedAt: 1_700_000_000_000,
  sourceFileName: "labcorp.pdf",
  sourceFileType: "pdf",
  ...overrides,
});

const makeBiomarker = (
  overrides: Partial<Biomarker> & Pick<Biomarker, "id" | "testId" | "status">,
): Biomarker => ({
  name: "Glucose",
  value: 95,
  unit: "mg/dL",
  confidence: "high",
  userVerified: false,
  ...overrides,
});

describe("buildBreakdownMap", () => {
  it("groups counts by test id and status", () => {
    const biomarkers: Biomarker[] = [
      makeBiomarker({ id: "1", testId: "t1", status: "normal" }),
      makeBiomarker({ id: "2", testId: "t1", status: "normal" }),
      makeBiomarker({ id: "3", testId: "t1", status: "high" }),
      makeBiomarker({ id: "4", testId: "t2", status: "low" }),
      makeBiomarker({ id: "5", testId: "t2", status: "unknown" }),
    ];

    const map = buildBreakdownMap(biomarkers);

    expect(map.get("t1")).toEqual({ total: 3, normal: 2, high: 1, low: 0, unknown: 0 });
    expect(map.get("t2")).toEqual({ total: 2, normal: 0, high: 0, low: 1, unknown: 1 });
    expect(map.get("t3")).toBeUndefined();
  });

  it("returns an empty map for no biomarkers", () => {
    expect(buildBreakdownMap([]).size).toBe(0);
  });
});

describe("computeHistoryStats", () => {
  it("aggregates counts and finds the latest date", () => {
    const tests: BloodTest[] = [
      makeTest({ id: "t1", uploadedAt: 1_700_000_000_000, testDate: 1_690_000_000_000 }),
      makeTest({ id: "t2", uploadedAt: 1_705_000_000_000 }), // no testDate → fallback uploadedAt
      makeTest({ id: "t3", uploadedAt: 1_695_000_000_000, testDate: 1_710_000_000_000 }),
    ];
    const biomarkers: Biomarker[] = [
      makeBiomarker({ id: "b1", testId: "t1", status: "normal" }),
      makeBiomarker({ id: "b2", testId: "t2", status: "high" }),
      makeBiomarker({ id: "b3", testId: "t3", status: "low" }),
      makeBiomarker({ id: "b4", testId: "t3", status: "low" }),
    ];

    const stats = computeHistoryStats(tests, biomarkers);

    expect(stats.testCount).toBe(3);
    expect(stats.biomarkerCount).toBe(4);
    expect(stats.latestDate).toBe(1_710_000_000_000); // t3's testDate is the most recent
  });

  it("returns null latestDate when there are no tests", () => {
    const stats = computeHistoryStats([], []);
    expect(stats).toEqual({ testCount: 0, biomarkerCount: 0, latestDate: null });
  });
});

describe("sortTests", () => {
  const tests: BloodTest[] = [
    makeTest({ id: "old", uploadedAt: 100, testDate: 50 }),
    makeTest({ id: "mid", uploadedAt: 200 }),
    makeTest({ id: "new", uploadedAt: 300, testDate: 400 }),
  ];

  it("orders newest → oldest by default", () => {
    const sorted = sortTests(tests, "newest");
    expect(sorted.map((t) => t.id)).toEqual(["new", "mid", "old"]);
  });

  it("orders oldest → newest when asked", () => {
    const sorted = sortTests(tests, "oldest");
    expect(sorted.map((t) => t.id)).toEqual(["old", "mid", "new"]);
  });

  it("does not mutate the input array", () => {
    const input = [...tests];
    sortTests(input, "newest");
    expect(input.map((t) => t.id)).toEqual(["old", "mid", "new"]);
  });
});
