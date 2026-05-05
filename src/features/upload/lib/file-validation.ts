import type { SourceFileType } from "@/shared/types";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const ACCEPTED_MIME_TYPES = {
  "application/pdf": [".pdf"],
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/webp": [".webp"],
  "image/heic": [".heic"],
  "image/heif": [".heif"],
  "text/csv": [".csv"],
} as const;

export type AcceptedMimeType = keyof typeof ACCEPTED_MIME_TYPES;

const IMAGE_MIME_TYPES: ReadonlySet<string> = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/heic",
  "image/heif",
]);

export function isAcceptedMimeType(mime: string): mime is AcceptedMimeType {
  return mime in ACCEPTED_MIME_TYPES;
}

export function isImageMimeType(mime: string): boolean {
  return IMAGE_MIME_TYPES.has(mime);
}

export function isHeicLikeMimeType(mime: string): boolean {
  return mime === "image/heic" || mime === "image/heif";
}

export function classifyFile(mime: string): SourceFileType | null {
  if (mime === "application/pdf") return "pdf";
  if (IMAGE_MIME_TYPES.has(mime)) return "image";
  if (mime === "text/csv") return "csv";
  return null;
}

export interface FileValidationError {
  code: "NO_FILE" | "INVALID_FILE_TYPE" | "FILE_TOO_LARGE";
  status: 400 | 413 | 415;
  message: string;
}

export function validateFile(
  file: File | null | undefined,
): FileValidationError | null {
  if (!file) {
    return { code: "NO_FILE", status: 400, message: "No file provided." };
  }
  if (!isAcceptedMimeType(file.type)) {
    return {
      code: "INVALID_FILE_TYPE",
      status: 415,
      message: `Unsupported file type: ${file.type || "unknown"}. Use PDF, JPG, PNG, WEBP, HEIC, or CSV.`,
    };
  }
  if (file.size > MAX_FILE_BYTES) {
    return {
      code: "FILE_TOO_LARGE",
      status: 413,
      message: `File is too large. Max ${MAX_FILE_BYTES / (1024 * 1024)} MB.`,
    };
  }
  return null;
}
