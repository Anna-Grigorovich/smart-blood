import { describe, expect, it } from "vitest";
import { computeStatus } from "@/shared/lib/biomarker-status";

describe("computeStatus", () => {
  it("returns 'unknown' when both ranges are missing", () => {
    expect(computeStatus(95)).toBe("unknown");
    expect(computeStatus(95, undefined, undefined)).toBe("unknown");
    expect(computeStatus(95, null, null)).toBe("unknown");
  });

  it("returns 'low' when value is below referenceMin", () => {
    expect(computeStatus(50, 70, 100)).toBe("low");
    expect(computeStatus(69.9, 70, 100)).toBe("low");
  });

  it("returns 'high' when value is above referenceMax", () => {
    expect(computeStatus(110, 70, 100)).toBe("high");
    expect(computeStatus(100.1, 70, 100)).toBe("high");
  });

  it("returns 'normal' inclusive on both bounds", () => {
    expect(computeStatus(85, 70, 100)).toBe("normal");
    expect(computeStatus(70, 70, 100)).toBe("normal");
    expect(computeStatus(100, 70, 100)).toBe("normal");
  });

  it("works with only a min range (acts as 'must be at least')", () => {
    expect(computeStatus(50, 60, null)).toBe("low");
    expect(computeStatus(60, 60, null)).toBe("normal");
    expect(computeStatus(9999, 60, null)).toBe("normal");
  });

  it("works with only a max range", () => {
    expect(computeStatus(50, null, 60)).toBe("normal");
    expect(computeStatus(70, null, 60)).toBe("high");
  });
});
