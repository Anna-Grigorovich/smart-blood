import { describe, expect, it } from "vitest";
import {
  computeBiomarkerSeries,
  computeTrendableBiomarkers,
  parseTrackedKey,
  trackedKey,
} from "@/features/trends/lib/trends-data";
import type { Biomarker, BloodTest } from "@/shared/types";

const makeTest = (overrides: Partial<BloodTest> & Pick<BloodTest, "id">): BloodTest => ({
  uploadedAt: 1_700_000_000_000,
  sourceFileName: "labcorp.pdf",
  sourceFileType: "pdf",
  ...overrides,
});

const makeBiomarker = (
  o: Partial<Biomarker> & Pick<Biomarker, "id" | "testId" | "name" | "unit" | "value">,
): Biomarker => ({
  status: "normal",
  confidence: "high",
  userVerified: false,
  ...o,
});

describe("trackedKey / parseTrackedKey", () => {
  it("round-trips name+unit", () => {
    const key = trackedKey({ name: "Hemoglobin A1c", unit: "%" });
    expect(parseTrackedKey(key)).toEqual({ name: "Hemoglobin A1c", unit: "%" });
  });
});

describe("computeTrendableBiomarkers", () => {
  it("returns biomarkers with 2+ data points, grouped by name+unit", () => {
    const tests: BloodTest[] = [
      makeTest({ id: "t1", testDate: 1000 }),
      makeTest({ id: "t2", testDate: 2000 }),
      makeTest({ id: "t3", testDate: 3000 }),
    ];
    const biomarkers: Biomarker[] = [
      makeBiomarker({ id: "1", testId: "t1", name: "Glucose", unit: "mg/dL", value: 95 }),
      makeBiomarker({ id: "2", testId: "t2", name: "Glucose", unit: "mg/dL", value: 105, status: "high" }),
      makeBiomarker({ id: "3", testId: "t3", name: "Glucose", unit: "mg/dL", value: 90 }),
      makeBiomarker({ id: "4", testId: "t1", name: "LDL", unit: "mg/dL", value: 100 }),
    ];

    const result = computeTrendableBiomarkers(tests, biomarkers);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      name: "Glucose",
      unit: "mg/dL",
      count: 3,
      lastValue: 90,
      lastDate: 3000,
    });
  });

  it("treats different units as different series (no mixing mmol/L and mg/dL)", () => {
    const tests: BloodTest[] = [makeTest({ id: "t1" }), makeTest({ id: "t2" })];
    const biomarkers: Biomarker[] = [
      makeBiomarker({ id: "1", testId: "t1", name: "Glucose", unit: "mg/dL", value: 95 }),
      makeBiomarker({ id: "2", testId: "t2", name: "Glucose", unit: "mmol/L", value: 5.3 }),
    ];

    expect(computeTrendableBiomarkers(tests, biomarkers)).toEqual([]);
  });

  it("ignores biomarkers whose test was deleted", () => {
    const tests: BloodTest[] = [makeTest({ id: "t1" }), makeTest({ id: "t2" })];
    const biomarkers: Biomarker[] = [
      makeBiomarker({ id: "1", testId: "t1", name: "Glucose", unit: "mg/dL", value: 95 }),
      makeBiomarker({ id: "2", testId: "t2", name: "Glucose", unit: "mg/dL", value: 100 }),
      makeBiomarker({ id: "3", testId: "ghost", name: "Glucose", unit: "mg/dL", value: 999 }),
    ];

    const result = computeTrendableBiomarkers(tests, biomarkers);
    expect(result[0].count).toBe(2);
  });

  it("orders out-of-range biomarkers first, then normal, then unknown", () => {
    const tests: BloodTest[] = [
      makeTest({ id: "t1", testDate: 1000 }),
      makeTest({ id: "t2", testDate: 2000 }),
    ];
    const biomarkers: Biomarker[] = [
      makeBiomarker({ id: "1", testId: "t1", name: "Aaa", unit: "u", value: 1 }),
      makeBiomarker({ id: "2", testId: "t2", name: "Aaa", unit: "u", value: 2 }), // normal
      makeBiomarker({ id: "3", testId: "t1", name: "Bbb", unit: "u", value: 1 }),
      makeBiomarker({ id: "4", testId: "t2", name: "Bbb", unit: "u", value: 2, status: "high" }),
      makeBiomarker({ id: "5", testId: "t1", name: "Ccc", unit: "u", value: 1 }),
      makeBiomarker({ id: "6", testId: "t2", name: "Ccc", unit: "u", value: 2, status: "unknown" }),
    ];

    const result = computeTrendableBiomarkers(tests, biomarkers);
    expect(result.map((r) => r.name)).toEqual(["Bbb", "Aaa", "Ccc"]);
  });

  it("returns an empty array when no biomarker has 2+ points", () => {
    const tests: BloodTest[] = [makeTest({ id: "t1" }), makeTest({ id: "t2" })];
    const biomarkers: Biomarker[] = [
      makeBiomarker({ id: "1", testId: "t1", name: "Aaa", unit: "u", value: 1 }),
      makeBiomarker({ id: "2", testId: "t2", name: "Bbb", unit: "u", value: 2 }),
    ];

    expect(computeTrendableBiomarkers(tests, biomarkers)).toEqual([]);
  });
});

describe("computeBiomarkerSeries", () => {
  it("returns points sorted ascending by date and surfaces the latest reference range", () => {
    const tests: BloodTest[] = [
      makeTest({ id: "t1", testDate: 3000 }),
      makeTest({ id: "t2", testDate: 1000 }),
      makeTest({ id: "t3", testDate: 2000 }),
    ];
    const biomarkers: Biomarker[] = [
      makeBiomarker({
        id: "b1",
        testId: "t1",
        name: "Glucose",
        unit: "mg/dL",
        value: 90,
        referenceMin: 70,
        referenceMax: 100,
      }),
      makeBiomarker({
        id: "b2",
        testId: "t2",
        name: "Glucose",
        unit: "mg/dL",
        value: 95,
        referenceMin: 70,
        referenceMax: 100,
      }),
      makeBiomarker({
        id: "b3",
        testId: "t3",
        name: "Glucose",
        unit: "mg/dL",
        value: 105,
        status: "high",
        referenceMin: 70,
        referenceMax: 100,
      }),
    ];

    const series = computeBiomarkerSeries(tests, biomarkers, "Glucose", "mg/dL");

    expect(series.points.map((p) => p.date)).toEqual([1000, 2000, 3000]);
    expect(series.points.map((p) => p.value)).toEqual([95, 105, 90]);
    expect(series.referenceMin).toBe(70);
    expect(series.referenceMax).toBe(100);
  });

  it("falls back to uploadedAt when testDate is absent", () => {
    const tests: BloodTest[] = [
      makeTest({ id: "t1", uploadedAt: 1000 }),
      makeTest({ id: "t2", uploadedAt: 5000, testDate: 2000 }),
    ];
    const biomarkers: Biomarker[] = [
      makeBiomarker({ id: "b1", testId: "t1", name: "X", unit: "u", value: 1 }),
      makeBiomarker({ id: "b2", testId: "t2", name: "X", unit: "u", value: 2 }),
    ];

    const series = computeBiomarkerSeries(tests, biomarkers, "X", "u");
    expect(series.points.map((p) => p.date)).toEqual([1000, 2000]);
  });

  it("returns an empty series when the biomarker doesn't exist", () => {
    const tests: BloodTest[] = [makeTest({ id: "t1" })];
    const biomarkers: Biomarker[] = [
      makeBiomarker({ id: "b1", testId: "t1", name: "X", unit: "u", value: 1 }),
    ];

    const series = computeBiomarkerSeries(tests, biomarkers, "Glucose", "mg/dL");
    expect(series.points).toEqual([]);
    expect(series.referenceMin).toBeUndefined();
  });
});
