import { z } from "zod";

export const biomarkerStatusSchema = z.enum(["normal", "high", "low", "unknown"]);

export const biomarkerConfidenceSchema = z.enum(["high", "medium", "low"]);

export const sourceFileTypeSchema = z.enum(["pdf", "image", "csv"]);

const finiteNumber = z.number().refine(Number.isFinite, "Must be finite");

const nullableFiniteNumber = z
  .union([finiteNumber, z.null()])
  .transform((v) => (v === null ? null : v));

export const biomarkerSchema = z.object({
  id: z.string().min(1),
  testId: z.string().min(1),
  name: z.string().min(1),
  value: finiteNumber,
  unit: z.string().min(1),
  referenceMin: finiteNumber.optional(),
  referenceMax: finiteNumber.optional(),
  status: biomarkerStatusSchema,
  confidence: biomarkerConfidenceSchema,
  userVerified: z.boolean(),
});

// Some biomarkers (ratios, indices) genuinely have no printed unit — accept
// missing/empty/null and normalize to em-dash so the UI has something to show.
const unitField = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((v) => {
    if (v === null || v === undefined) return "—";
    const trimmed = v.trim();
    return trimmed.length === 0 ? "—" : trimmed;
  });

export const extractedBiomarkerSchema = z.object({
  name: z.string().trim().min(1),
  value: finiteNumber,
  unit: unitField,
  referenceMin: nullableFiniteNumber,
  referenceMax: nullableFiniteNumber,
  confidence: biomarkerConfidenceSchema,
});

export const extractionResponseSchema = z.object({
  biomarkers: z.array(extractedBiomarkerSchema),
  testDate: z
    .union([z.string().min(1), z.null()])
    .transform((v) => (v === null || v === undefined ? null : v)),
  sourceFileType: sourceFileTypeSchema,
  warnings: z.array(z.string()),
});

export const errorResponseSchema = z.object({
  error: z.string(),
  code: z.string(),
});

export type BiomarkerInput = z.infer<typeof biomarkerSchema>;
export type ExtractedBiomarker = z.infer<typeof extractedBiomarkerSchema>;
export type ExtractionResponse = z.infer<typeof extractionResponseSchema>;
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
