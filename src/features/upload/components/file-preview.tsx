"use client";

import { FileText, Image as ImageIcon, Sheet, X } from "lucide-react";
import { classifyFile } from "@/features/upload/lib/file-validation";
import { formatBytes } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";

interface FilePreviewProps {
  file: File;
  onRemove: () => void;
  disabled?: boolean;
}

function iconFor(file: File) {
  switch (classifyFile(file.type)) {
    case "pdf":
      return FileText;
    case "image":
      return ImageIcon;
    case "csv":
      return Sheet;
    default:
      return FileText;
  }
}

export function FilePreview({ file, onRemove, disabled }: FilePreviewProps) {
  const Icon = iconFor(file);

  return (
    <div className="flex items-center gap-4 rounded-md border border-border bg-surface px-5 py-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-background text-muted-foreground">
        <Icon size={18} strokeWidth={1.25} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-body text-foreground">{file.name}</p>
        <p className="text-small text-muted-foreground">{formatBytes(file.size)}</p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label="Remove file"
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors",
          "hover:bg-muted hover:text-foreground",
          "disabled:pointer-events-none disabled:opacity-40",
        )}
      >
        <X size={16} strokeWidth={1.25} />
      </button>
    </div>
  );
}
