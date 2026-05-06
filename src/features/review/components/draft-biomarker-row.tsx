"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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

function isDraftReady(d: Draft): boolean {
  return (
    d.name.trim().length > 0 &&
    d.unit.trim().length > 0 &&
    parseOptionalNumber(d.value) !== undefined
  );
}

function isDraftEmpty(d: Draft): boolean {
  return !d.name && !d.value && !d.unit && !d.min && !d.max;
}

export function DraftBiomarkerRow({ testId, onDismiss }: DraftBiomarkerRowProps) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const rowRef = useRef<HTMLTableRowElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const valueInputRef = useRef<HTMLInputElement>(null);
  const unitInputRef = useRef<HTMLInputElement>(null);
  const draftRef = useRef<Draft>(EMPTY);
  const savedRef = useRef(false);

  // Mirror current draft into a ref so commit handlers always see the latest
  // values regardless of when their closure was created.
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  // Auto-focus the first cell on mount.
  useEffect(() => {
    nameInputRef.current?.focus();
  }, []);

  const valueParsed = parseOptionalNumber(draft.value);
  const minParsed = parseOptionalNumber(draft.min);
  const maxParsed = parseOptionalNumber(draft.max);
  const previewStatus =
    valueParsed !== undefined ? computeStatus(valueParsed, minParsed, maxParsed) : null;

  const tryCommit = useCallback((): boolean => {
    if (savedRef.current) return false;
    const d = draftRef.current;
    const value = parseOptionalNumber(d.value);
    if (!d.name.trim() || !d.unit.trim() || value === undefined) return false;

    const min = parseOptionalNumber(d.min);
    const max = parseOptionalNumber(d.max);

    savedRef.current = true;
    const biomarker: Biomarker = {
      id: crypto.randomUUID(),
      testId,
      name: d.name.trim(),
      value,
      unit: d.unit.trim(),
      referenceMin: min,
      referenceMax: max,
      status: computeStatus(value, min, max),
      confidence: "high",
      userVerified: true,
    };
    void bloodTestRepository.addBiomarker(biomarker).then(onDismiss);
    return true;
  }, [onDismiss, testId]);

  const tryDismissIfEmpty = useCallback((): boolean => {
    if (savedRef.current) return false;
    if (isDraftEmpty(draftRef.current)) {
      onDismiss();
      return true;
    }
    return false;
  }, [onDismiss]);

  // Click-outside the row → commit if ready, dismiss if empty, otherwise stay.
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (savedRef.current) return;
      if (rowRef.current && !rowRef.current.contains(e.target as Node)) {
        if (!tryCommit()) tryDismissIfEmpty();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [tryCommit, tryDismissIfEmpty]);

  // Keyboard: Esc dismisses; Enter commits (or jumps to first empty required).
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onDismiss();
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (tryCommit()) return;
      // Jump to the first missing required field.
      const d = draftRef.current;
      if (!d.name.trim()) nameInputRef.current?.focus();
      else if (parseOptionalNumber(d.value) === undefined)
        valueInputRef.current?.focus();
      else if (!d.unit.trim()) unitInputRef.current?.focus();
    }
  };

  // Focus-out from the row entirely. relatedTarget is null when focus moves to
  // a non-focusable target (page padding, body) — treat that as "outside" too,
  // otherwise clicking on empty page area after editing min/max would no-op.
  const handleRowBlur = (e: React.FocusEvent<HTMLTableRowElement>) => {
    if (savedRef.current) return;
    const next = e.relatedTarget as Node | null;
    const movedOutside = !next || !e.currentTarget.contains(next);
    if (!movedOutside) return;
    // Defer one tick so any pending input onChange settles into state.
    setTimeout(() => {
      if (savedRef.current) return;
      tryCommit();
    }, 0);
  };

  const update = <K extends keyof Draft>(key: K, val: string) => {
    setDraft((d) => ({ ...d, [key]: val }));
  };

  // The status preview should appear as soon as a parseable value exists.
  const showStatus =
    isDraftReady(draft) && previewStatus && previewStatus !== "unknown";

  return (
    <tr
      ref={rowRef}
      onBlur={handleRowBlur}
      className="align-top transition-colors [&>td]:border-t [&>td]:border-border [&>td]:bg-accent/[0.04] [&:hover>td]:bg-accent/[0.07]"
      aria-label="New biomarker draft row"
    >
      <td className="py-2 first:pl-6 last:pr-6">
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
      <td className="py-2 font-mono text-sm tabular-nums first:pl-6 last:pr-6">
        <input
          ref={valueInputRef}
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
      <td className="py-2 font-mono text-sm first:pl-6 last:pr-6">
        <input
          ref={unitInputRef}
          type="text"
          value={draft.unit}
          onChange={(e) => update("unit", e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Unit"
          placeholder="g/dL"
          className="editable-input"
        />
      </td>
      <td className="py-2 font-mono text-sm tabular-nums first:pl-6 last:pr-6">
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
      <td className="py-2 first:pl-6 last:pr-6">
        {showStatus ? <StatusPill status={previewStatus} /> : null}
      </td>
      <td className="py-2 first:pl-6 last:pr-6" />
      <td className="py-2 text-right first:pl-6 last:pr-6">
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
