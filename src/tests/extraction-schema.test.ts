import { describe, expect, it } from "vitest";
import {
  extractedBiomarkerSchema,
  extractionResponseSchema,
} from "@/shared/schemas/biomarker";

describe("extractedBiomarkerSchema", () => {
  const valid = {
    name: "Hemoglobin",
    value: 14.5,
    unit: "g/dL",
    referenceMin: 12,
    referenceMax: 16,
    confidence: "high" as const,
  };

  it("accepts a well-formed biomarker", () => {
    expect(extractedBiomarkerSchema.parse(valid)).toMatchObject(valid);
  });

  it("accepts null reference bounds", () => {
    const result = extractedBiomarkerSchema.parse({
      ...valid,
      referenceMin: null,
      referenceMax: null,
    });
    expect(result.referenceMin).toBeNull();
    expect(result.referenceMax).toBeNull();
  });

  it("rejects missing required fields", () => {
    expect(extractedBiomarkerSchema.safeParse({ ...valid, name: undefined }).success).toBe(false);
    expect(extractedBiomarkerSchema.safeParse({ ...valid, value: undefined }).success).toBe(false);
    expect(extractedBiomarkerSchema.safeParse({ ...valid, confidence: undefined }).success).toBe(
      false,
    );
  });

  it("rejects empty name", () => {
    expect(extractedBiomarkerSchema.safeParse({ ...valid, name: "" }).success).toBe(false);
  });

  it("normalizes missing/empty unit to em-dash", () => {
    expect(extractedBiomarkerSchema.parse({ ...valid, unit: "" }).unit).toBe("—");
    expect(extractedBiomarkerSchema.parse({ ...valid, unit: "   " }).unit).toBe("—");
    expect(extractedBiomarkerSchema.parse({ ...valid, unit: null }).unit).toBe("—");
    expect(extractedBiomarkerSchema.parse({ ...valid, unit: undefined }).unit).toBe("—");
  });

  it("rejects non-finite values", () => {
    expect(
      extractedBiomarkerSchema.safeParse({ ...valid, value: Number.POSITIVE_INFINITY }).success,
    ).toBe(false);
    expect(
      extractedBiomarkerSchema.safeParse({ ...valid, value: Number.NaN }).success,
    ).toBe(false);
  });

  it("rejects unknown confidence values", () => {
    expect(
      extractedBiomarkerSchema.safeParse({ ...valid, confidence: "unknown" }).success,
    ).toBe(false);
    expect(
      extractedBiomarkerSchema.safeParse({ ...valid, confidence: "VERY_HIGH" }).success,
    ).toBe(false);
  });

  it("rejects wrong types", () => {
    expect(
      extractedBiomarkerSchema.safeParse({ ...valid, value: "14.5" }).success,
    ).toBe(false);
    expect(
      extractedBiomarkerSchema.safeParse({ ...valid, name: 5 }).success,
    ).toBe(false);
  });
});

describe("extractionResponseSchema", () => {
  const validResponse = {
    biomarkers: [
      {
        name: "Hemoglobin",
        value: 14.5,
        unit: "g/dL",
        referenceMin: 12,
        referenceMax: 16,
        confidence: "high" as const,
      },
    ],
    testDate: "2024-03-15",
    sourceFileType: "pdf" as const,
    warnings: [],
  };

  it("accepts a valid response", () => {
    expect(extractionResponseSchema.parse(validResponse)).toMatchObject(validResponse);
  });

  it("accepts null testDate", () => {
    const out = extractionResponseSchema.parse({ ...validResponse, testDate: null });
    expect(out.testDate).toBeNull();
  });

  it("accepts an empty biomarkers array", () => {
    const out = extractionResponseSchema.parse({
      ...validResponse,
      biomarkers: [],
    });
    expect(out.biomarkers).toEqual([]);
  });

  it("rejects an unknown sourceFileType", () => {
    expect(
      extractionResponseSchema.safeParse({ ...validResponse, sourceFileType: "video" }).success,
    ).toBe(false);
  });

  it("rejects warnings that are not strings", () => {
    expect(
      extractionResponseSchema.safeParse({ ...validResponse, warnings: [123] }).success,
    ).toBe(false);
  });
});
