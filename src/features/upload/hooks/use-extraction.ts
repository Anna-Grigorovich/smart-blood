"use client";

import { useCallback, useState } from "react";
import { computeStatus } from "@/shared/lib/biomarker-status";
import { bloodTestRepository } from "@/shared/storage/blood-test-repository";
import {
  extractionResponseSchema,
  type ExtractionResponse,
} from "@/shared/schemas/biomarker";
import type { Biomarker, BloodTest } from "@/shared/types";

type ExtractionState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; response: ExtractionResponse; testId: string }
  | { status: "empty"; response: ExtractionResponse }
  | { status: "error"; code: string; message: string };

interface ApiErrorBody {
  error?: string;
  code?: string;
}

function parseTestDate(iso: string | null): number | undefined {
  if (!iso) return undefined;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : undefined;
}

export function useExtraction() {
  const [state, setState] = useState<ExtractionState>({ status: "idle" });

  const reset = useCallback(() => setState({ status: "idle" }), []);

  const extract = useCallback(async (file: File) => {
    setState({ status: "loading" });

    const formData = new FormData();
    formData.append("file", file);

    let res: Response;
    try {
      res = await fetch("/api/extract", { method: "POST", body: formData });
    } catch {
      setState({
        status: "error",
        code: "NETWORK_ERROR",
        message: "Couldn't reach the server. Check your connection and retry.",
      });
      return;
    }

    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as ApiErrorBody;
      setState({
        status: "error",
        code: body.code ?? `HTTP_${res.status}`,
        message:
          body.error ?? "Something went wrong while extracting biomarkers.",
      });
      return;
    }

    const json = (await res.json().catch(() => null)) as unknown;
    const parsed = extractionResponseSchema.safeParse(json);
    if (!parsed.success) {
      setState({
        status: "error",
        code: "BAD_RESPONSE",
        message: "The server returned an unexpected response.",
      });
      return;
    }

    const response = parsed.data;

    if (response.biomarkers.length === 0) {
      setState({ status: "empty", response });
      return;
    }

    try {
      const testId = await persistExtraction({
        file,
        response,
      });
      setState({ status: "success", response, testId });
    } catch (err) {
      setState({
        status: "error",
        code: "PERSIST_FAILED",
        message:
          err instanceof Error
            ? `Couldn't save to local storage: ${err.message}`
            : "Couldn't save to local storage.",
      });
    }
  }, []);

  const createEmptyTest = useCallback(
    async (file: File, response: ExtractionResponse): Promise<string> => {
      return persistExtraction({ file, response: { ...response, biomarkers: [] } });
    },
    [],
  );

  return { state, extract, reset, createEmptyTest } as const;
}

async function persistExtraction(params: {
  file: File;
  response: ExtractionResponse;
}): Promise<string> {
  const { file, response } = params;
  const testId = crypto.randomUUID();

  const test: BloodTest = {
    id: testId,
    uploadedAt: Date.now(),
    sourceFileName: file.name,
    sourceFileType: response.sourceFileType,
    testDate: parseTestDate(response.testDate),
  };

  const userVerifiedDefault = response.sourceFileType === "csv";
  const baseTimestamp = Date.now();

  // Stagger createdAt by index so the table renders biomarkers in the order
  // Gemini (or the CSV) returned them — typical lab reports list panels in
  // a deliberate sequence (CBC, then metabolic, etc.).
  const biomarkers: Biomarker[] = response.biomarkers.map((b, i) => ({
    id: crypto.randomUUID(),
    testId,
    name: b.name,
    value: b.value,
    unit: b.unit,
    referenceMin: b.referenceMin ?? undefined,
    referenceMax: b.referenceMax ?? undefined,
    status: computeStatus(b.value, b.referenceMin, b.referenceMax),
    confidence: b.confidence,
    userVerified: userVerifiedDefault,
    createdAt: baseTimestamp + i,
  }));

  await bloodTestRepository.create(test, biomarkers);
  return testId;
}
