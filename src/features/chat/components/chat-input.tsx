"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import { ArrowUp, Square } from "lucide-react";
import { cn } from "@/shared/lib/utils";

const PLACEHOLDERS = [
  "Ask about a biomarker, e.g. 'How has my Hemoglobin changed?'",
  "Ask about your latest test, e.g. 'What's out of range?'",
  "Compare tests, e.g. 'Compare my last two results.'",
  "Ask about a trend, e.g. 'What does my MCHC trend look like?'",
] as const;

const MAX_CHARS = 1500;

interface ChatInputProps {
  onSend: (text: string) => void;
  onStop: () => void;
  busy: boolean;
  disabled?: boolean;
}

export const ChatInput = forwardRef<HTMLTextAreaElement, ChatInputProps>(function ChatInput(
  { onSend, onStop, busy, disabled },
  externalRef,
) {
  const innerRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState("");
  const [placeholder, setPlaceholder] = useState<string>(PLACEHOLDERS[0]);

  // Rotate placeholder while empty.
  useEffect(() => {
    if (value.length > 0) return;
    let index = 0;
    const id = window.setInterval(() => {
      index = (index + 1) % PLACEHOLDERS.length;
      setPlaceholder(PLACEHOLDERS[index]);
    }, 4500);
    return () => window.clearInterval(id);
  }, [value.length]);

  // Auto-resize.
  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [value]);

  // Forward the ref.
  useEffect(() => {
    if (typeof externalRef === "function") externalRef(innerRef.current);
    else if (externalRef) externalRef.current = innerRef.current;
  }, [externalRef]);

  const submit = () => {
    if (busy || disabled) return;
    const trimmed = value.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const charsLeft = MAX_CHARS - value.length;
  const overLimit = charsLeft < 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-2"
    >
      <div
        className={cn(
          "flex items-end gap-2 rounded-md border border-border bg-surface p-2 transition-shadow",
          "focus-within:ring-2 focus-within:ring-accent/30",
          disabled && "opacity-60",
        )}
      >
        <textarea
          ref={innerRef}
          value={value}
          onChange={(e) => setValue(e.target.value.slice(0, MAX_CHARS + 200))}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          rows={1}
          aria-label="Ask Smart Blood"
          className={cn(
            "flex-1 resize-none border-0 bg-transparent px-2 py-2 text-body text-foreground outline-none",
            "placeholder:text-muted-foreground/60",
          )}
        />
        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop generating"
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-surface text-foreground",
              "transition-colors hover:bg-muted",
            )}
          >
            <Square size={14} strokeWidth={1.5} fill="currentColor" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={disabled || overLimit || value.trim().length === 0}
            aria-label="Send message"
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground",
              "transition-colors hover:bg-primary/90",
              "disabled:pointer-events-none disabled:opacity-40",
            )}
          >
            <ArrowUp size={16} strokeWidth={1.75} />
          </button>
        )}
      </div>
      <div className="flex items-center justify-between px-2 text-caption text-[0.7rem] uppercase tracking-[0.1em] text-muted-foreground/70">
        <span>
          <kbd className="font-mono text-[0.65rem] uppercase">Enter</kbd> to send · <kbd className="font-mono text-[0.65rem] uppercase">Shift</kbd>+<kbd className="font-mono text-[0.65rem] uppercase">Enter</kbd> for new line
        </span>
        <span className={cn(overLimit && "text-status-high")}>
          {value.length}/{MAX_CHARS}
        </span>
      </div>
    </form>
  );
});
