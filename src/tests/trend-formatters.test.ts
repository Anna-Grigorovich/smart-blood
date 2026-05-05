import { describe, expect, it } from "vitest";
import {
  pickDateFormat,
  spanInDays,
  spanOf,
} from "@/features/trends/lib/format";

const day = 24 * 60 * 60 * 1000;

describe("pickDateFormat", () => {
  it("uses 'MMM d' for short ranges (≤ 90 days)", () => {
    expect(pickDateFormat(7 * day)).toBe("MMM d");
    expect(pickDateFormat(90 * day)).toBe("MMM d");
  });

  it("uses 'MMM yyyy' for longer ranges", () => {
    expect(pickDateFormat(91 * day)).toBe("MMM yyyy");
    expect(pickDateFormat(2 * 365 * day)).toBe("MMM yyyy");
  });

  it("treats zero/single-point spans as short range", () => {
    expect(pickDateFormat(0)).toBe("MMM d");
  });
});

describe("spanOf / spanInDays", () => {
  it("returns 0 for zero or one point", () => {
    expect(spanOf([])).toBe(0);
    expect(spanOf([{ date: 1000 }])).toBe(0);
    expect(spanInDays([])).toBe(0);
  });

  it("returns the difference between first and last point in ms / days", () => {
    const points = [{ date: 0 }, { date: 5 * day }, { date: 30 * day }];
    expect(spanOf(points)).toBe(30 * day);
    expect(spanInDays(points)).toBe(30);
  });
});
