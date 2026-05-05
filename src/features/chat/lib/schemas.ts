import { z } from "zod";

export const chatRoleSchema = z.enum(["user", "assistant"]);

export const chatMessageSchema = z.object({
  role: chatRoleSchema,
  content: z.string().min(1).max(8000),
});

export const chatContextSchema = z.object({
  tests: z.array(
    z.object({
      id: z.string().min(1),
      sourceFileName: z.string().min(1),
      sourceFileType: z.enum(["pdf", "image", "csv"]),
      uploadedAt: z.number().finite(),
      testDate: z.number().finite().optional(),
      notes: z.string().optional(),
    }),
  ),
  biomarkers: z.array(
    z.object({
      id: z.string().min(1),
      testId: z.string().min(1),
      name: z.string().min(1),
      value: z.number().finite(),
      unit: z.string(),
      referenceMin: z.number().finite().optional(),
      referenceMax: z.number().finite().optional(),
      status: z.enum(["normal", "high", "low", "unknown"]),
      confidence: z.enum(["high", "medium", "low"]),
      userVerified: z.boolean(),
    }),
  ),
});

export const chatRequestSchema = z.object({
  messages: z.array(chatMessageSchema).min(1).max(50),
  context: chatContextSchema,
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type ChatContextInput = z.infer<typeof chatContextSchema>;
