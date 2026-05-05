"use client";

import { useCallback, useMemo } from "react";
import { ErrorCode, useDropzone, type FileRejection } from "react-dropzone";
import { ACCEPTED_MIME_TYPES, MAX_FILE_BYTES } from "@/features/upload/lib/file-validation";
import { cn } from "@/shared/lib/utils";

interface FileDropzoneProps {
  onFileSelected: (file: File) => void;
  disabled?: boolean;
}

function rejectionMessage(rejection: FileRejection): string {
  const first = rejection.errors[0];
  switch (first?.code) {
    case ErrorCode.FileInvalidType:
      return "That file type isn't supported. Use PDF, JPG, PNG, WEBP, HEIC, or CSV.";
    case ErrorCode.FileTooLarge:
      return `File is too large. Max ${MAX_FILE_BYTES / (1024 * 1024)} MB.`;
    case ErrorCode.TooManyFiles:
      return "Drop just one file at a time.";
    default:
      return first?.message ?? "We couldn't accept that file.";
  }
}

export function FileDropzone({ onFileSelected, disabled }: FileDropzoneProps) {
  const onDrop = useCallback(
    (accepted: File[]) => {
      if (accepted[0]) onFileSelected(accepted[0]);
    },
    [onFileSelected],
  );

  const accept = useMemo(
    () => ACCEPTED_MIME_TYPES as unknown as Record<string, string[]>,
    [],
  );

  const {
    getRootProps,
    getInputProps,
    isDragActive,
    isDragAccept,
    isDragReject,
    fileRejections,
    open,
  } = useDropzone({
    accept,
    maxSize: MAX_FILE_BYTES,
    multiple: false,
    disabled,
    onDrop,
    noClick: false,
    noKeyboard: false,
  });

  const rejection = fileRejections[0];

  return (
    <div className="space-y-3">
      <div
        {...getRootProps({
          className: cn(
            "group relative flex flex-col items-center justify-center gap-4 rounded-md border bg-surface px-8 py-16 text-center transition-colors",
            "border-dashed",
            "cursor-pointer",
            disabled && "pointer-events-none opacity-60",
            !isDragActive && !isDragReject && "border-border hover:border-foreground/40",
            isDragAccept && "border-accent bg-accent/5",
            isDragReject && "border-status-high bg-status-high-bg",
          ),
        })}
      >
        <input {...getInputProps()} />

        <div
          aria-hidden
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background transition-colors",
            isDragAccept && "border-accent text-accent",
            isDragReject && "border-status-high text-status-high",
          )}
        >
          {/* Minimal upload glyph: arrow-into-tray */}
          <svg
            viewBox="0 0 24 24"
            width={20}
            height={20}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.25}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 16V4" />
            <path d="m7 9 5-5 5 5" />
            <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
          </svg>
        </div>

        <div className="space-y-1">
          <p className="font-serif text-h3 text-foreground">
            {isDragReject
              ? "We can't accept that"
              : isDragActive
                ? "Drop to upload"
                : "Drop a file here"}
          </p>
          <p className="text-small text-muted-foreground">
            …or{" "}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                open();
              }}
              className="underline underline-offset-4 hover:text-foreground"
            >
              browse
            </button>
. PDF, image (JPG, PNG, WEBP, HEIC), or CSV — up to {MAX_FILE_BYTES / (1024 * 1024)} MB. Phone photos work directly.
          </p>
        </div>
      </div>

      {rejection ? (
        <p className="text-small text-status-high">{rejectionMessage(rejection)}</p>
      ) : null}
    </div>
  );
}
