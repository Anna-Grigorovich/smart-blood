import { describe, expect, it } from "vitest";
import {
  buildSystemPrompt,
  REQUIRED_DISCLAIMER,
} from "@/features/chat/lib/system-prompt";
import type { ChatContextInput } from "@/features/chat/lib/schemas";

const sampleContext: ChatContextInput = {
  tests: [
    {
      id: "t1",
      sourceFileName: "labcorp-2024-03.pdf",
      sourceFileType: "pdf",
      uploadedAt: 1_710_000_000_000,
      testDate: 1_709_900_000_000,
    },
  ],
  biomarkers: [
    {
      id: "b1",
      testId: "t1",
      name: "Hemoglobin",
      value: 14.5,
      unit: "g/dL",
      referenceMin: 12,
      referenceMax: 16,
      status: "normal",
      confidence: "high",
      userVerified: false,
    },
  ],
};

describe("buildSystemPrompt", () => {
  const prompt = buildSystemPrompt(sampleContext);

  it("establishes the assistant's role", () => {
    expect(prompt).toMatch(/Smart Blood/);
    expect(prompt).toMatch(/health-data assistant/i);
  });

  it("embeds the user's data inside a clearly delimited block", () => {
    expect(prompt).toMatch(/<data>/);
    expect(prompt).toMatch(/<\/data>/);
    const dataStart = prompt.indexOf("<data>");
    const dataEnd = prompt.indexOf("</data>");
    expect(dataStart).toBeGreaterThan(-1);
    expect(dataEnd).toBeGreaterThan(dataStart);
    const block = prompt.slice(dataStart, dataEnd);
    expect(block).toContain("Hemoglobin");
    expect(block).toContain("14.5");
    expect(block).toContain("g/dL");
  });

  it("forbids invented data (anti-hallucination)", () => {
    expect(prompt).toMatch(/do not invent/i);
    expect(prompt).toMatch(/only.*from this data|reason ONLY from this data/i);
  });

  it("requires the medical disclaimer in every response", () => {
    expect(prompt).toContain(REQUIRED_DISCLAIMER);
    expect(prompt).toMatch(/end your response with this disclaimer/i);
  });

  it("forbids diagnosis, prescription, and treatment recommendations", () => {
    expect(prompt).toMatch(/do not diagnose/i);
    expect(prompt).toMatch(/do not prescribe/i);
  });

  it("instructs Markdown formatting and bolding biomarker names", () => {
    expect(prompt).toMatch(/markdown/i);
    expect(prompt).toMatch(/\*\*Hemoglobin\*\*|bold.*biomarker/i);
  });

  it("sets the tone instruction (calm, not alarmist)", () => {
    expect(prompt).toMatch(/avoid alarm|tone/i);
  });
});
