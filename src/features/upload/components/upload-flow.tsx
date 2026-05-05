"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, RotateCcw } from "lucide-react";
import { FileDropzone } from "@/features/upload/components/file-dropzone";
import { FilePreview } from "@/features/upload/components/file-preview";
import { ExtractButton } from "@/features/upload/components/extract-button";
import { ExtractionProgress } from "@/features/upload/components/extraction-progress";
import { useExtraction } from "@/features/upload/hooks/use-extraction";
import { cn } from "@/shared/lib/utils";

export function UploadFlow() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const { state, extract, reset, createEmptyTest } = useExtraction();

  useEffect(() => {
    if (state.status === "success") {
      router.push(`/review/${state.testId}`);
    }
  }, [state, router]);

  const isLoading = state.status === "loading";

  const handleSelect = (selected: File) => {
    setFile(selected);
    if (state.status !== "idle") reset();
  };

  const handleRemove = () => {
    setFile(null);
    reset();
  };

  const handleExtract = () => {
    if (!file) return;
    extract(file);
  };

  const handleEmptyContinue = async () => {
    if (!file || state.status !== "empty") return;
    try {
      const testId = await createEmptyTest(file, state.response);
      router.push(`/review/${testId}`);
    } catch {
      // Surface as a fresh error
      handleExtract();
    }
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <FileDropzone onFileSelected={handleSelect} disabled={isLoading} />
      ) : (
        <FilePreview file={file} onRemove={handleRemove} disabled={isLoading} />
      )}

      {state.status === "loading" ? (
        <ExtractionProgress />
      ) : state.status === "empty" ? (
        <div className="space-y-3 rounded-md border border-border bg-surface px-5 py-5">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={18}
              strokeWidth={1.25}
              className="mt-0.5 shrink-0 text-status-low"
            />
            <div className="space-y-1">
              <p className="text-body text-foreground">
                We didn't find any biomarkers in this file.
              </p>
              <p className="text-small text-muted-foreground">
                You can still create a test and add values manually on the next page.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={handleEmptyContinue}
              className={cn(
                "inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground",
                "transition-colors hover:bg-primary/90",
              )}
            >
              Add manually
            </button>
            <button
              type="button"
              onClick={handleRemove}
              className={cn(
                "inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-foreground",
                "transition-colors hover:bg-muted",
              )}
            >
              Try a different file
            </button>
          </div>
        </div>
      ) : state.status === "error" ? (
        <div className="space-y-3 rounded-md border border-status-high/40 bg-status-high-bg px-5 py-5">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={18}
              strokeWidth={1.25}
              className="mt-0.5 shrink-0 text-status-high"
            />
            <div className="space-y-1">
              <p className="text-body text-foreground">{state.message}</p>
              <p className="text-caption text-[0.7rem] uppercase tracking-[0.12em] text-muted-foreground">
                {state.code}
              </p>
            </div>
          </div>
          {file ? (
            <div className="flex pt-1">
              <button
                type="button"
                onClick={handleExtract}
                className={cn(
                  "inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 text-sm font-medium text-foreground",
                  "transition-colors hover:bg-muted",
                )}
              >
                <RotateCcw size={14} strokeWidth={1.5} />
                Try again
              </button>
            </div>
          ) : null}
        </div>
      ) : file && state.status === "idle" ? (
        <div className="flex justify-end">
          <ExtractButton onClick={handleExtract} disabled={!file} />
        </div>
      ) : null}
    </div>
  );
}
