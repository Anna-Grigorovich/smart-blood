import { describe, expect, it } from "vitest";
import { parseBiomarkerCsv } from "@/features/upload/lib/csv-parser";

describe("parseBiomarkerCsv", () => {
  it("parses a well-formed CSV with all columns", () => {
    const csv = [
      "name,value,unit,reference_min,reference_max",
      "Hemoglobin,14.5,g/dL,12,16",
      "Glucose,95,mg/dL,70,100",
    ].join("\n");

    const { biomarkers, warnings } = parseBiomarkerCsv(csv);

    expect(warnings).toEqual([]);
    expect(biomarkers).toHaveLength(2);
    expect(biomarkers[0]).toMatchObject({
      name: "Hemoglobin",
      value: 14.5,
      unit: "g/dL",
      referenceMin: 12,
      referenceMax: 16,
      confidence: "high",
    });
  });

  it("handles headers in mixed case and with spaces", () => {
    const csv = [
      "Name, Value ,UNIT,Reference Min,reference max",
      "Glucose,95,mg/dL,70,100",
    ].join("\n");

    const { biomarkers, warnings } = parseBiomarkerCsv(csv);
    expect(warnings).toEqual([]);
    expect(biomarkers).toHaveLength(1);
    expect(biomarkers[0].name).toBe("Glucose");
    expect(biomarkers[0].referenceMin).toBe(70);
  });

  it("treats reference columns as optional and uses null when missing", () => {
    const csv = ["name,value,unit", "Glucose,95,mg/dL"].join("\n");
    const { biomarkers } = parseBiomarkerCsv(csv);
    expect(biomarkers[0].referenceMin).toBeNull();
    expect(biomarkers[0].referenceMax).toBeNull();
  });

  it("warns and skips rows with missing required fields", () => {
    const csv = [
      "name,value,unit,reference_min,reference_max",
      "Glucose,95,mg/dL,70,100",
      ",10,mg/dL,1,5", // missing name
      "X,abc,mg/dL,1,5", // unparseable value
      "Y,3,,1,5", // missing unit
    ].join("\n");

    const { biomarkers, warnings } = parseBiomarkerCsv(csv);
    expect(biomarkers).toHaveLength(1);
    expect(warnings).toHaveLength(3);
    expect(warnings.every((w) => w.includes("skipped"))).toBe(true);
  });

  it("returns a warning if required headers are absent", () => {
    const csv = "value,unit\n95,mg/dL";
    const { biomarkers, warnings } = parseBiomarkerCsv(csv);
    expect(biomarkers).toEqual([]);
    expect(warnings[0]).toContain("Missing required column");
  });

  it("returns a warning for an empty input", () => {
    const { biomarkers, warnings } = parseBiomarkerCsv("");
    expect(biomarkers).toEqual([]);
    expect(warnings).toEqual(["CSV is empty."]);
  });

  it("handles quoted fields containing commas", () => {
    const csv = [
      "name,value,unit",
      '"LDL, calculated",100,mg/dL',
    ].join("\n");
    const { biomarkers } = parseBiomarkerCsv(csv);
    expect(biomarkers).toHaveLength(1);
    expect(biomarkers[0].name).toBe("LDL, calculated");
  });
});
