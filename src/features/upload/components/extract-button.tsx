"use client";

import { ArrowRight } from "lucide-react";
import { cn } from "@/shared/lib/utils";

interface ExtractButtonProps {
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  label?: string;
}

export function ExtractButton({
  onClick,
  disabled,
  loading,
  label = "Extract biomarkers",
}: ExtractButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-md px-6 text-sm font-medium",
        "bg-primary text-primary-foreground",
        "transition-colors hover:bg-primary/90",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-50",
      )}
    >
      <span>{loading ? "Extracting…" : label}</span>
      {!loading ? <ArrowRight size={16} strokeWidth={1.5} /> : null}
    </button>
  );
}
