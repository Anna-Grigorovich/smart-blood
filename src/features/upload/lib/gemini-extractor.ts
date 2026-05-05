import { GoogleGenerativeAI } from "@google/generative-ai";
import { extractedBiomarkerSchema, type ExtractedBiomarker } from "@/shared/schemas/biomarker";
import { z } from "zod";
import { EXTRACTION_PROMPT, GEMINI_RESPONSE_SCHEMA } from "./extraction-prompt";

const GEMINI_MODEL = "gemini-2.5-flash";

const geminiRawResponseSchema = z.object({
  testDate: z.union([z.string(), z.null()]).optional().default(null),
  biomarkers: z.array(extractedBiomarkerSchema),
});

export interface GeminiExtractionResult {
  biomarkers: ExtractedBiomarker[];
  testDate: string | null;
}

export type GeminiErrorCause =
  | "GEMINI_FAILURE"
  | "GEMINI_INVALID_OUTPUT"
  | "GEMINI_QUOTA_EXCEEDED"
  | "GEMINI_OVERLOADED";

export class GeminiExtractionError extends Error {
  constructor(
    message: string,
    readonly cause: GeminiErrorCause,
    readonly detail?: unknown,
  ) {
    super(message);
    this.name = "GeminiExtractionError";
  }
}

function bufferToBase64(buf: ArrayBuffer): string {
  return Buffer.from(buf).toString("base64");
}

export async function extractBiomarkersWithGemini(params: {
  apiKey: string;
  fileBytes: ArrayBuffer;
  mimeType: string;
}): Promise<GeminiExtractionResult> {
  const { apiKey, fileBytes, mimeType } = params;

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: GEMINI_MODEL,
    generationConfig: {
      responseMimeType: "application/json",
      // SDK type defs are loose around enum-typed schemas; cast is intentional.
      responseSchema: GEMINI_RESPONSE_SCHEMA as never,
      temperature: 0.1,
    },
  });

  let rawText: string;
  try {
    const result = await model.generateContent([
      { text: EXTRACTION_PROMPT },
      {
        inlineData: {
          data: bufferToBase64(fileBytes),
          mimeType,
        },
      },
    ]);
    rawText = result.response.text();
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    const isQuota = /\b429\b|quota|rate limit/i.test(detail);
    const isOverloaded =
      /\b503\b|service unavailable|high demand|overloaded|unavailable/i.test(detail);
    let cause: GeminiErrorCause = "GEMINI_FAILURE";
    if (isQuota) cause = "GEMINI_QUOTA_EXCEEDED";
    else if (isOverloaded) cause = "GEMINI_OVERLOADED";
    throw new GeminiExtractionError("Gemini API call failed", cause, detail);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new GeminiExtractionError(
      "Gemini returned invalid JSON",
      "GEMINI_INVALID_OUTPUT",
      rawText.slice(0, 200),
    );
  }

  const validation = geminiRawResponseSchema.safeParse(parsed);
  if (!validation.success) {
    throw new GeminiExtractionError(
      "Gemini response did not match expected schema",
      "GEMINI_INVALID_OUTPUT",
      validation.error.issues,
    );
  }

  const testDate =
    validation.data.testDate && validation.data.testDate.trim().length > 0
      ? validation.data.testDate.trim()
      : null;

  return {
    biomarkers: validation.data.biomarkers,
    testDate,
  };
}
