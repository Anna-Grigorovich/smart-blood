import { SchemaType } from "@google/generative-ai";

/**
 * Schema passed to Gemini's responseSchema for strict JSON output.
 * Keep aligned with extractedBiomarkerSchema (zod) — zod re-validates the
 * response on the server before we trust it.
 */
export const GEMINI_RESPONSE_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    testDate: {
      type: SchemaType.STRING,
      description:
        "Date the lab work was performed, ISO format (YYYY-MM-DD). Empty string if not present in the document.",
      nullable: true,
    },
    biomarkers: {
      type: SchemaType.ARRAY,
      description:
        "Every biomarker measurement found in the report. Empty array if none.",
      items: {
        type: SchemaType.OBJECT,
        properties: {
          name: {
            type: SchemaType.STRING,
            description:
              "Canonical English name of the biomarker (e.g. 'Hemoglobin' rather than 'HGB').",
          },
          value: {
            type: SchemaType.NUMBER,
            description: "Measured numeric value.",
          },
          unit: {
            type: SchemaType.STRING,
            description:
              "Unit exactly as printed on the report (e.g. 'g/dL', 'mmol/L'). Do not convert.",
          },
          referenceMin: {
            type: SchemaType.NUMBER,
            description: "Lower bound of reference range, or null if not printed.",
            nullable: true,
          },
          referenceMax: {
            type: SchemaType.NUMBER,
            description: "Upper bound of reference range, or null if not printed.",
            nullable: true,
          },
          confidence: {
            type: SchemaType.STRING,
            format: "enum",
            enum: ["high", "medium", "low"],
            description:
              "high = name+value+unit unambiguous; medium = some field unclear; low = significant uncertainty.",
          },
        },
        required: ["name", "value", "unit", "confidence"],
      },
    },
  },
  required: ["biomarkers"],
} as const;

export const EXTRACTION_PROMPT = `You are reading a clinical blood test report.

Extract every biomarker measurement you can find. For each measurement provide:
- name: canonical English name (e.g. "Hemoglobin" not "HGB" or "Hb"; "Low-Density Lipoprotein" not "LDL-C")
- value: the numeric measurement
- unit: the unit string EXACTLY as printed on the report — do not convert units. If the report shows no unit (e.g. ratios, indices, ordinal scores), use the em-dash "—".
- referenceMin / referenceMax: the printed reference range, or null if absent
- confidence:
    - "high" — name, value, and unit are clearly visible and unambiguous
    - "medium" — at least one field is partially unclear or the value is hard to read
    - "low" — significant uncertainty about any field

Also extract testDate (the date the lab work was drawn / performed) as an ISO date string YYYY-MM-DD if present. If you cannot determine the date, return null.

Strict rules:
- Do NOT invent or hallucinate biomarkers that are not in the document.
- If you find no biomarkers at all, return an empty array — do not guess.
- Skip patient names, doctor names, clinic info, addresses, signatures, page numbers, and any free-text notes.
- Preserve units as printed (e.g. "10^3/uL" stays "10^3/uL"; do not normalize to "K/uL").
- Keep biomarker names in standard English even if the document is in another language.

Return ONLY the JSON conforming to the provided schema — no commentary.`;
