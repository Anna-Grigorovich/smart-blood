"use client";

import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { StatusPill } from "@/features/review/components/status-pill";
import { computeStatus } from "@/shared/lib/biomarker-status";
import { bloodTestRepository } from "@/shared/storage/blood-test-repository";
import { cn } from "@/shared/lib/utils";
import type { Biomarker } from "@/shared/types";

interface AddBiomarkerDialogProps {
  testId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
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

function isReady(d: Draft): boolean {
  return (
    d.name.trim().length > 0 &&
    d.unit.trim().length > 0 &&
    parseOptionalNumber(d.value) !== undefined
  );
}

const fieldLabel =
  "text-caption text-[0.7rem] font-medium uppercase tracking-[0.1em] text-muted-foreground";

const fieldInput = cn(
  "h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-foreground",
  "transition-shadow outline-none placeholder:text-muted-foreground/60",
  "focus-visible:border-accent/60 focus-visible:ring-2 focus-visible:ring-accent/20",
);

export function AddBiomarkerDialog({
  testId,
  open,
  onOpenChange,
}: AddBiomarkerDialogProps) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Reset whenever the dialog (re)opens. Cancel/Esc/backdrop close → next open
  // sees an empty form.
  useEffect(() => {
    if (open) {
      setDraft(EMPTY);
      setSubmitting(false);
      // Focus the first field shortly after the dialog mounts.
      const t = setTimeout(() => nameInputRef.current?.focus(), 30);
      return () => clearTimeout(t);
    }
  }, [open]);

  const update = <K extends keyof Draft>(key: K, val: string) => {
    setDraft((d) => ({ ...d, [key]: val }));
  };

  const valueParsed = parseOptionalNumber(draft.value);
  const minParsed = parseOptionalNumber(draft.min);
  const maxParsed = parseOptionalNumber(draft.max);
  const previewStatus =
    valueParsed !== undefined ? computeStatus(valueParsed, minParsed, maxParsed) : null;
  const ready = isReady(draft);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || submitting) return;
    const value = parseOptionalNumber(draft.value);
    if (value === undefined) return;
    setSubmitting(true);

    const biomarker: Biomarker = {
      id: crypto.randomUUID(),
      testId,
      name: draft.name.trim(),
      value,
      unit: draft.unit.trim(),
      referenceMin: minParsed,
      referenceMax: maxParsed,
      status: computeStatus(value, minParsed, maxParsed),
      confidence: "high",
      userVerified: true,
      createdAt: Date.now(),
    };

    try {
      await bloodTestRepository.addBiomarker(biomarker);
      onOpenChange(false);
    } catch {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="gap-0 p-0 sm:max-w-md"
        showCloseButton={false}
      >
        <form onSubmit={handleSubmit}>
          <DialogHeader className="gap-2 px-6 pb-4 pt-6">
            <DialogTitle className="font-serif text-h3 leading-tight text-foreground">
              Add biomarker
            </DialogTitle>
            <p className="text-small text-muted-foreground">
              Enter a value manually. We'll calculate the status from the reference range you provide.
            </p>
          </DialogHeader>

          <div className="space-y-4 px-6 pb-6">
            <div className="space-y-1.5">
              <label htmlFor="add-bm-name" className={fieldLabel}>
                Name
              </label>
              <input
                ref={nameInputRef}
                id="add-bm-name"
                type="text"
                value={draft.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="e.g. Hemoglobin"
                aria-label="Biomarker name"
                className={fieldInput}
                autoComplete="off"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="add-bm-value" className={fieldLabel}>
                  Value
                </label>
                <input
                  id="add-bm-value"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={draft.value}
                  onChange={(e) => update("value", e.target.value)}
                  placeholder="0.00"
                  aria-label="Value"
                  className={cn(fieldInput, "font-mono tabular-nums")}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="add-bm-unit" className={fieldLabel}>
                  Unit
                </label>
                <input
                  id="add-bm-unit"
                  type="text"
                  value={draft.unit}
                  onChange={(e) => update("unit", e.target.value)}
                  placeholder="g/dL"
                  aria-label="Unit"
                  className={cn(fieldInput, "font-mono")}
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className={fieldLabel}>Reference range (optional)</span>
              <div className="grid grid-cols-2 gap-4">
                <input
                  id="add-bm-min"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={draft.min}
                  onChange={(e) => update("min", e.target.value)}
                  placeholder="min"
                  aria-label="Reference minimum"
                  className={cn(fieldInput, "font-mono tabular-nums")}
                />
                <input
                  id="add-bm-max"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={draft.max}
                  onChange={(e) => update("max", e.target.value)}
                  placeholder="max"
                  aria-label="Reference maximum"
                  className={cn(fieldInput, "font-mono tabular-nums")}
                />
              </div>
            </div>

            <div
              className="flex items-center gap-2 pt-1 text-small text-muted-foreground"
              aria-live="polite"
            >
              <span>Status:</span>
              {previewStatus && previewStatus !== "unknown" ? (
                <StatusPill status={previewStatus} />
              ) : (
                <span className="text-muted-foreground/70">—</span>
              )}
            </div>
          </div>

          <DialogFooter className="m-0 flex flex-row items-center justify-end gap-2 border-t border-border bg-muted/30 px-6 py-4">
            <DialogClose
              type="button"
              className="inline-flex h-10 items-center rounded-md px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Cancel
            </DialogClose>
            <button
              type="submit"
              disabled={!ready || submitting}
              className={cn(
                "inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground",
                "transition-opacity hover:opacity-90",
                "disabled:cursor-not-allowed disabled:opacity-40",
              )}
            >
              {submitting ? "Adding…" : "Add biomarker"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
