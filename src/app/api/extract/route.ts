import type { NextRequest } from "next/server";
import {
  extractBiomarkersWithGemini,
  GeminiExtractionError,
  type GeminiErrorCause,
} from "@/features/upload/lib/gemini-extractor";
import { parseBiomarkerCsv } from "@/features/upload/lib/csv-parser";
import { classifyFile, isHeicLikeMimeType, validateFile } from "@/features/upload/lib/file-validation";
import {
  extractionResponseSchema,
  type ExtractionResponse,
} from "@/shared/schemas/biomarker";

export const runtime = "nodejs";

interface ApiError {
  error: string;
  code: string;
}

function errorResponse(status: number, body: ApiError) {
  return Response.json(body, { status });
}

function mapGeminiError(cause: GeminiErrorCause): { status: number; error: string } {
  switch (cause) {
    case "GEMINI_INVALID_OUTPUT":
      return {
        status: 422,
        error: "The AI returned a response we couldn't parse. Try again, or use a clearer file.",
      };
    case "GEMINI_QUOTA_EXCEEDED":
      return {
        status: 429,
        error:
          "Gemini quota exceeded. Wait a minute and retry, or check your billing/plan at https://ai.google.dev.",
      };
    case "GEMINI_OVERLOADED":
      return {
        status: 503,
        error:
          "Gemini is temporarily overloaded. This is on Google's side — wait 30–60 seconds and try again.",
      };
    case "GEMINI_FAILURE":
    default:
      return {
        status: 500,
        error: "We couldn't reach the AI extraction service. Check your API key and try again.",
      };
  }
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return errorResponse(503, {
      code: "KEY_NOT_CONFIGURED",
      error:
        "GEMINI_API_KEY not configured. Add it to .env.local and restart dev server.",
    });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse(400, {
      code: "INVALID_FORM_DATA",
      error: "Could not parse multipart/form-data body.",
    });
  }

  const fileEntry = formData.get("file");
  const file = fileEntry instanceof File ? fileEntry : null;

  const validation = validateFile(file);
  if (validation || !file) {
    return errorResponse(validation?.status ?? 400, {
      code: validation?.code ?? "NO_FILE",
      error: validation?.message ?? "No file provided.",
    });
  }

  const sourceFileType = classifyFile(file.type);
  if (!sourceFileType) {
    return errorResponse(415, {
      code: "INVALID_FILE_TYPE",
      error: `Unsupported file type: ${file.type}.`,
    });
  }

  // CSV — parse server-side, skip Gemini entirely.
  if (sourceFileType === "csv") {
    let text: string;
    try {
      text = await file.text();
    } catch {
      return errorResponse(400, {
        code: "FILE_READ_FAILED",
        error: "Could not read CSV file contents.",
      });
    }

    const { biomarkers, warnings } = parseBiomarkerCsv(text);
    const response: ExtractionResponse = {
      biomarkers,
      testDate: null,
      sourceFileType: "csv",
      warnings,
    };
    return Response.json(extractionResponseSchema.parse(response));
  }

  // PDF / image → Gemini.
  let bytes: ArrayBuffer;
  try {
    bytes = await file.arrayBuffer();
  } catch {
    return errorResponse(400, {
      code: "FILE_READ_FAILED",
      error: "Could not read uploaded file.",
    });
  }

  try {
    const { biomarkers, testDate } = await extractBiomarkersWithGemini({
      apiKey,
      fileBytes: bytes,
      mimeType: file.type,
    });

    const response: ExtractionResponse = {
      biomarkers,
      testDate,
      sourceFileType,
      warnings: [],
    };
    return Response.json(extractionResponseSchema.parse(response));
  } catch (err) {
    if (err instanceof GeminiExtractionError) {
      console.error("[extract]", err.cause, err.message, err.detail);

      // HEIC/HEIF files rely on Gemini's server-side decoder. If Gemini
      // returns *any* failure on these formats, surface a focused 415 so
      // the user can fall back to a JPG/PNG without confusion.
      if (
        isHeicLikeMimeType(file.type) &&
        (err.cause === "GEMINI_FAILURE" || err.cause === "GEMINI_INVALID_OUTPUT")
      ) {
        return errorResponse(415, {
          code: "HEIC_NOT_DECODED",
          error:
            "HEIC format temporarily unavailable. Please convert to JPG or PNG and try again.",
        });
      }

      const { status, error } = mapGeminiError(err.cause);
      return errorResponse(status, { code: err.cause, error });
    }
    console.error("[extract] unexpected error", err);
    return errorResponse(500, {
      code: "INTERNAL_ERROR",
      error: "Unexpected error during extraction.",
    });
  }
}
