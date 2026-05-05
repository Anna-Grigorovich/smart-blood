"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { computeStatus } from "@/shared/lib/biomarker-status";
import { bloodTestRepository } from "@/shared/storage/blood-test-repository";
import type { Biomarker } from "@/shared/types";
import { cn } from "@/shared/lib/utils";

interface AddBiomarkerRowProps {
  testId: string;
}

interface DraftRow {
  name: string;
  value: string;
  unit: string;
  referenceMin: string;
  referenceMax: string;
}

const EMPTY: DraftRow = {
  name: "",
  value: "",
  unit: "",
  referenceMin: "",
  referenceMax: "",
};

function parseOptionalNumber(s: string): number | undefined {
  const trimmed = s.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : undefined;
}

export function AddBiomarkerRow({ testId }: AddBiomarkerRowProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DraftRow>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setDraft(EMPTY);
    setError(null);
    setOpen(false);
  };

  const update = <K extends keyof DraftRow>(key: K, val: string) => {
    setDraft((d) => ({ ...d, [key]: val }));
  };

  const save = async () => {
    const value = parseOptionalNumber(draft.value);
    if (!draft.name.trim() || !draft.unit.trim() || value === undefined) {
      setError("Name, value, and unit are required.");
      return;
    }
    const referenceMin = parseOptionalNumber(draft.referenceMin);
    const referenceMax = parseOptionalNumber(draft.referenceMax);
    const biomarker: Biomarker = {
      id: crypto.randomUUID(),
      testId,
      name: draft.name.trim(),
      value,
      unit: draft.unit.trim(),
      referenceMin,
      referenceMax,
      status: computeStatus(value, referenceMin, referenceMax),
      confidence: "high",
      userVerified: true,
    };
    await bloodTestRepository.addBiomarker(biomarker);
    reset();
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex h-10 items-center gap-2 rounded-md border border-dashed border-border bg-surface px-4 text-sm font-medium text-muted-foreground",
          "transition-colors hover:border-foreground/40 hover:text-foreground",
        )}
      >
        <Plus size={14} strokeWidth={1.5} />
        Add biomarker
      </button>
    );
  }

  return (
    <div className="space-y-2 rounded-md border border-border bg-surface p-4">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-[1.2fr_0.8fr_0.6fr_0.5fr_0.5fr]">
        <input
          autoFocus
          value={draft.name}
          onChange={(e) => update("name", e.target.value)}
          placeholder="Name"
          aria-label="Name"
          className="h-9 rounded-sm border border-border bg-background px-2 outline-none focus:border-foreground/40"
        />
        <input
          value={draft.value}
          onChange={(e) => update("value", e.target.value)}
          placeholder="Value"
          aria-label="Value"
          inputMode="decimal"
          className="h-9 rounded-sm border border-border bg-background px-2 font-mono text-right tabular-nums outline-none focus:border-foreground/40"
        />
        <input
          value={draft.unit}
          onChange={(e) => update("unit", e.target.value)}
          placeholder="Unit"
          aria-label="Unit"
          className="h-9 rounded-sm border border-border bg-background px-2 font-mono outline-none focus:border-foreground/40"
        />
        <input
          value={draft.referenceMin}
          onChange={(e) => update("referenceMin", e.target.value)}
          placeholder="Min"
          aria-label="Reference minimum"
          inputMode="decimal"
          className="h-9 rounded-sm border border-border bg-background px-2 font-mono text-right tabular-nums outline-none focus:border-foreground/40"
        />
        <input
          value={draft.referenceMax}
          onChange={(e) => update("referenceMax", e.target.value)}
          placeholder="Max"
          aria-label="Reference maximum"
          inputMode="decimal"
          className="h-9 rounded-sm border border-border bg-background px-2 font-mono text-right tabular-nums outline-none focus:border-foreground/40"
        />
      </div>
      {error ? <p className="text-small text-status-high">{error}</p> : null}
      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={save}
          className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Add
        </button>
      </div>
    </div>
  );
}
