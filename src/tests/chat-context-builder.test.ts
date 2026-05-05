import { describe, expect, it } from "vitest";
import {
  formatContextForPrompt,
  MAX_TESTS_IN_CONTEXT,
  summarizeContext,
  trimContext,
} from "@/features/chat/lib/context-builder";
import type { ChatContextInput } from "@/features/chat/lib/schemas";

function makeTest(
  overrides: Partial<ChatContextInput["tests"][number]> &
    Pick<ChatContextInput["tests"][number], "id">,
): ChatContextInput["tests"][number] {
  return {
    sourceFileName: "labcorp.pdf",
    sourceFileType: "pdf",
    uploadedAt: 1_700_000_000_000,
    ...overrides,
  };
}

function makeBiomarker(
  overrides: Partial<ChatContextInput["biomarkers"][number]> &
    Pick<ChatContextInput["biomarkers"][number], "id" | "testId">,
): ChatContextInput["biomarkers"][number] {
  return {
    name: "Glucose",
    value: 95,
    unit: "mg/dL",
    status: "normal",
    confidence: "high",
    userVerified: false,
    ...overrides,
  };
}

describe("trimContext", () => {
  it(`keeps at most ${MAX_TESTS_IN_CONTEXT} tests, most recent first`, () => {
    const tests = Array.from({ length: 15 }, (_, i) =>
      makeTest({ id: `t${i}`, testDate: i * 1000 }),
    );
    const biomarkers = tests.map((t) =>
      makeBiomarker({ id: `b-${t.id}`, testId: t.id }),
    );

    const result = trimContext({ tests, biomarkers });

    expect(result.tests).toHaveLength(MAX_TESTS_IN_CONTEXT);
    expect(result.tests[0].id).toBe("t14"); // newest
    expect(result.tests[result.tests.length - 1].id).toBe("t5");
  });

  it("drops biomarkers belonging to trimmed tests", () => {
    const tests = Array.from({ length: 12 }, (_, i) =>
      makeTest({ id: `t${i}`, testDate: i * 1000 }),
    );
    const biomarkers = tests.map((t) =>
      makeBiomarker({ id: `b-${t.id}`, testId: t.id }),
    );

    const result = trimContext({ tests, biomarkers });

    const remainingIds = new Set(result.tests.map((t) => t.id));
    for (const b of result.biomarkers) {
      expect(remainingIds.has(b.testId)).toBe(true);
    }
    expect(result.biomarkers).toHaveLength(MAX_TESTS_IN_CONTEXT);
  });

  it("uses uploadedAt when testDate is missing", () => {
    const tests = [
      makeTest({ id: "older", uploadedAt: 1000 }),
      makeTest({ id: "newer", uploadedAt: 2000 }),
    ];
    const result = trimContext({ tests, biomarkers: [] });
    expect(result.tests.map((t) => t.id)).toEqual(["newer", "older"]);
  });
});

describe("formatContextForPrompt", () => {
  it("emits valid JSON with grouped biomarkers per test", () => {
    const ctx: ChatContextInput = {
      tests: [
        makeTest({ id: "t1", testDate: 1_710_000_000_000 }),
        makeTest({ id: "t2", uploadedAt: 1_715_000_000_000 }),
      ],
      biomarkers: [
        makeBiomarker({ id: "b1", testId: "t1", name: "Hemoglobin", value: 14, unit: "g/dL" }),
        makeBiomarker({ id: "b2", testId: "t1", name: "Glucose", value: 95, unit: "mg/dL" }),
        makeBiomarker({ id: "b3", testId: "t2", name: "LDL", value: 100, unit: "mg/dL" }),
      ],
    };

    const output = formatContextForPrompt(ctx);
    const parsed = JSON.parse(output);

    expect(parsed.tests).toHaveLength(2);
    const t1 = parsed.tests.find((t: { id: string }) => t.id === "t1");
    expect(t1.biomarkers).toHaveLength(2);
    expect(t1.biomarkers.map((b: { name: string }) => b.name).sort()).toEqual([
      "Glucose",
      "Hemoglobin",
    ]);
    const t2 = parsed.tests.find((t: { id: string }) => t.id === "t2");
    expect(t2.biomarkers).toHaveLength(1);
    expect(t2.date).toBeNull(); // no testDate set
  });

  it("omits referenceMin/referenceMax when undefined", () => {
    const ctx: ChatContextInput = {
      tests: [makeTest({ id: "t1" })],
      biomarkers: [makeBiomarker({ id: "b1", testId: "t1" })],
    };
    const output = JSON.parse(formatContextForPrompt(ctx));
    expect(output.tests[0].biomarkers[0].referenceMin).toBeUndefined();
    expect(output.tests[0].biomarkers[0].referenceMax).toBeUndefined();
  });
});

describe("summarizeContext", () => {
  it("returns counts and bounding dates", () => {
    const ctx: ChatContextInput = {
      tests: [
        makeTest({ id: "t1", testDate: 100 }),
        makeTest({ id: "t2", testDate: 500 }),
        makeTest({ id: "t3", testDate: 300 }),
      ],
      biomarkers: [
        makeBiomarker({ id: "b1", testId: "t1" }),
        makeBiomarker({ id: "b2", testId: "t1" }),
      ],
    };

    expect(summarizeContext(ctx)).toEqual({
      testCount: 3,
      biomarkerCount: 2,
      earliest: 100,
      latest: 500,
    });
  });

  it("returns null bounds for an empty context", () => {
    expect(summarizeContext({ tests: [], biomarkers: [] })).toEqual({
      testCount: 0,
      biomarkerCount: 0,
      earliest: null,
      latest: null,
    });
  });
});
