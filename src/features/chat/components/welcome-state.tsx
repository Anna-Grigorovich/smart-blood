"use client";

import { ArrowRight } from "lucide-react";
import { cn } from "@/shared/lib/utils";

const SUGGESTIONS = [
  "What's out of range in my latest test?",
  "How has my Hemoglobin changed over time?",
  "Compare my last two tests.",
  "Which biomarkers should I keep an eye on?",
] as const;

interface WelcomeStateProps {
  testCount: number;
  biomarkerCount: number;
  onAsk: (text: string) => void;
  disabled?: boolean;
}

export function WelcomeState({ testCount, biomarkerCount, onAsk, disabled }: WelcomeStateProps) {
  const greeting =
    testCount === 0
      ? "I have no test data to work with yet."
      : `I have access to your ${testCount} ${testCount === 1 ? "test" : "tests"} with ${biomarkerCount} biomarker${biomarkerCount === 1 ? "" : "s"}.`;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="font-serif text-h2 text-foreground">Hi.</h2>
        <p className="max-w-xl text-body text-muted-foreground">
          {greeting} Ask me about trends, recent results, or specific biomarkers — I'll answer
          using only what's in your data.
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-caption text-[0.7rem] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Try asking
        </p>
        <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {SUGGESTIONS.map((q) => (
            <li key={q}>
              <button
                type="button"
                onClick={() => onAsk(q)}
                disabled={disabled}
                className={cn(
                  "group flex w-full items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3 text-left text-small text-foreground",
                  "transition-colors hover:border-foreground/30 hover:bg-muted/40",
                  "disabled:pointer-events-none disabled:opacity-50",
                )}
              >
                <span className="truncate">{q}</span>
                <ArrowRight
                  size={14}
                  strokeWidth={1.5}
                  className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
