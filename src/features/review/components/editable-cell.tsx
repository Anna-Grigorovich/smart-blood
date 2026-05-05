"use client";

import { useEffect, useRef, useState } from "react";
import { useDebouncedCommit } from "@/features/review/hooks/use-debounced-update";
import { cn } from "@/shared/lib/utils";

interface EditableCellProps {
  value: string;
  onCommit: (next: string) => void;
  type?: "text" | "number";
  placeholder?: string;
  align?: "left" | "right";
  ariaLabel: string;
  className?: string;
  /** When true, always render the input (used for new "add" row). */
  alwaysEditing?: boolean;
}

export function EditableCell({
  value,
  onCommit,
  type = "text",
  placeholder,
  align = "left",
  ariaLabel,
  className,
  alwaysEditing,
}: EditableCellProps) {
  const [isEditing, setIsEditing] = useState(Boolean(alwaysEditing));
  const [localValue, setLocalValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const { schedule, flush } = useDebouncedCommit<string>((next) => {
    onCommit(next);
  });

  useEffect(() => {
    if (!isEditing) setLocalValue(value);
  }, [value, isEditing]);

  useEffect(() => {
    if (isEditing && inputRef.current && !alwaysEditing) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing, alwaysEditing]);

  const startEdit = () => {
    setLocalValue(value);
    setIsEditing(true);
  };

  const commitNow = () => {
    flush();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setLocalValue(next);
    schedule(next);
  };

  const handleBlur = () => {
    commitNow();
    if (!alwaysEditing) setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commitNow();
      if (!alwaysEditing) setIsEditing(false);
      inputRef.current?.blur();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setLocalValue(value);
      if (!alwaysEditing) setIsEditing(false);
    }
  };

  if (isEditing || alwaysEditing) {
    return (
      <input
        ref={inputRef}
        type={type}
        value={localValue}
        onChange={handleChange}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        inputMode={type === "number" ? "decimal" : undefined}
        step={type === "number" ? "any" : undefined}
        className={cn(
          "h-8 w-full rounded-sm border border-border bg-background px-2 outline-none",
          "focus:border-foreground/40 focus:ring-1 focus:ring-foreground/10",
          align === "right" && "text-right",
          className,
        )}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={startEdit}
      aria-label={`Edit ${ariaLabel}`}
      className={cn(
        "block h-8 w-full rounded-sm px-2 text-left transition-colors hover:bg-muted",
        align === "right" && "text-right",
        !value && "text-muted-foreground",
        className,
      )}
    >
      {value || placeholder || "—"}
    </button>
  );
}
