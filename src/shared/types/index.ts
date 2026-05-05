export type SourceFileType = "pdf" | "image" | "csv";

export type BiomarkerStatus = "normal" | "high" | "low" | "unknown";

export type BiomarkerConfidence = "high" | "medium" | "low";

export type ChatRole = "user" | "assistant";

export interface BloodTest {
  id: string;
  uploadedAt: number;
  sourceFileName: string;
  sourceFileType: SourceFileType;
  testDate?: number;
  notes?: string;
}

export interface Biomarker {
  id: string;
  testId: string;
  name: string;
  value: number;
  unit: string;
  referenceMin?: number;
  referenceMax?: number;
  status: BiomarkerStatus;
  confidence: BiomarkerConfidence;
  userVerified: boolean;
}

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: number;
}
