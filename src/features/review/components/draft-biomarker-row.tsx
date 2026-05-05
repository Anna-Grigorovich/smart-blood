"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { StatusPill } from "@/features/review/components/status-pill";
import { computeStatus } from "@/shared/lib/biomarker-status";
import { bloodTestRepository } from "@/shared/storage/blood-test-repository";
import { cn } from "@/shared/lib/utils";
import type { Biomarker } from "@/shared/types";

interface DraftBiomarkerRowProps {
  testId: string;
  onDismiss: () => void;
}

interface Draft {
  name: string;
  value: string;
  unit: string;
  min: string;
  max: string;
}

const EMPTY: Draft = { name: "", value: "", unit: "", min: "", max: "" };

function parseOptionalNumber(s: string): number | undefined {
  const trimmed = s.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : undefined;
}

export function DraftBiomarkerRow({ testId, onDismiss }: DraftBiomarkerRowProps) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const rowRef = useRef<HTMLTableRowElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const savedRef = useRef(false);

  // Auto-focus the first cell when the draft row mounts.
  useEffect(() => {
    nameInputRef.current?.focus();
  }, []);

  const valueParsed = parseOptionalNumber(draft.value);
  const minParsed = parseOptionalNumber(draft.min);
  const maxParsed = parseOptionalNumber(draft.max);

  const isComplete =
    draft.name.trim().length > 0 &&
    draft.unit.trim().length > 0 &&
    valueParsed !== undefined;

  const isEmpty =
    !draft.name && !draft.value && !draft.unit && !draft.min && !draft.max;

  const previewStatus =
    valueParsed !== undefined ? computeStatus(valueParsed, minParsed, maxParsed) : null;

  // Click-outside: commit if complete, dismiss if empty, else stay.
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (savedRef.current) return;
      if (rowRef.current && !rowRef.current.contains(e.target as Node)) {
        if (isComplete && valueParsed !== undefined) {
          savedRef.current = true;
          const biomarker: Biomarker = {
            id: crypto.randomUUID(),
            testId,
            name: draft.name.trim(),
            value: valueParsed,
            unit: draft.unit.trim(),
            referenceMin: minParsed,
            referenceMax: maxParsed,
            status: computeStatus(valueParsed, minParsed, maxParsed),
            confidence: "high",
            userVerified: true,
          };
          void bloodTestRepository.addBiomarker(biomarker).then(onDismiss);
        } else if (isEmpty) {
          onDismiss();
        }
        // partial draft → keep editing
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [
    draft.name,
    draft.unit,
    isComplete,
    isEmpty,
    valueParsed,
    minParsed,
    maxParsed,
    onDismiss,
    testId,
  ]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onDismiss();
    } else if (e.key === "Enter" && isComplete) {
      e.preventDefault();
      // Trigger blur to fire click-outside save path consistently.
      (e.target as HTMLInputElement).blur();
      // Also dispatch a click outside the row to satisfy listeners.
      document.body.click?.();
    }
  };

  const update = <K extends keyof Draft>(key: K, val: string) => {
    setDraft((d) => ({ ...d, [key]: val }));
  };

  return (
    <tr
      ref={rowRef}
      className="align-top transition-colors [&>td]:border-t [&>td]:border-border [&>td]:bg-accent/[0.04] [&:hover>td]:bg-accent/[0.07]"
      aria-label="New biomarker draft row"
    >
      <td className="py-2">
        <input
          ref={nameInputRef}
          type="text"
          value={draft.name}
          onChange={(e) => update("name", e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Biomarker name"
          placeholder="e.g. Hemoglobin"
          className="editable-input"
        />
      </td>
      <td className="py-2 font-mono text-sm tabular-nums">
        <input
          type="number"
          inputMode="decimal"
          step="any"
          value={draft.value}
          onChange={(e) => update("value", e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Value"
          placeholder="0.00"
          className="editable-input text-right"
        />
      </td>
      <td className="py-2 font-mono text-sm">
        <input
          type="text"
          value={draft.unit}
          onChange={(e) => update("unit", e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Unit"
          placeholder="g/dL"
          className="editable-input"
        />
      </td>
      <td className="py-2 font-mono text-sm tabular-nums">
        <div className="flex w-full items-center gap-1.5">
          <input
            type="number"
            inputMode="decimal"
            step="any"
            value={draft.min}
            onChange={(e) => update("min", e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Reference minimum"
            placeholder="min"
            className="editable-input min-w-0 flex-1 text-right"
          />
          <span className="shrink-0 text-muted-foreground">–</span>
          <input
            type="number"
            inputMode="decimal"
            step="any"
            value={draft.max}
            onChange={(e) => update("max", e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Reference maximum"
            placeholder="max"
            className="editable-input min-w-0 flex-1 text-right"
          />
        </div>
      </td>
      <td className="py-2">
        {previewStatus && previewStatus !== "unknown" ? (
          <StatusPill status={previewStatus} />
        ) : null}
      </td>
      <td className="py-2" />
      <td className="py-2 text-right">
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Discard draft"
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
          )}
        >
          <X size={14} strokeWidth={1.25} />
        </button>
      </td>
    </tr>
  );
}
