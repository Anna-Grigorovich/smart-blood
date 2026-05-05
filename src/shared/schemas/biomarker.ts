import { z } from "zod";

export const biomarkerStatusSchema = z.enum(["normal", "high", "low", "unknown"]);

export const biomarkerConfidenceSchema = z.enum(["high", "medium", "low"]);

export const biomarkerSchema = z.object({
  id: z.string().min(1),
  testId: z.string().min(1),
  name: z.string().min(1),
  value: z.number().finite(),
  unit: z.string().min(1),
  referenceMin: z.number().finite().optional(),
  referenceMax: z.number().finite().optional(),
  status: biomarkerStatusSchema,
  confidence: biomarkerConfidenceSchema,
  userVerified: z.boolean(),
});

export const extractedBiomarkerSchema = z.object({
  name: z.string().min(1),
  value: z.number().finite(),
  unit: z.string().min(1),
  referenceMin: z.number().finite().optional(),
  referenceMax: z.number().finite().optional(),
  confidence: biomarkerConfidenceSchema,
});

export const extractionResultSchema = z.object({
  testDate: z.string().optional(),
  biomarkers: z.array(extractedBiomarkerSchema),
});

export type BiomarkerInput = z.infer<typeof biomarkerSchema>;
export type ExtractedBiomarker = z.infer<typeof extractedBiomarkerSchema>;
export type ExtractionResult = z.infer<typeof extractionResultSchema>;
