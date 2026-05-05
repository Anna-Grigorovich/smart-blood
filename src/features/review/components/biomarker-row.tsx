"use client";

import { useState } from "react";
import { AlertCircle, Trash2 } from "lucide-react";
import { EditableCell } from "@/features/review/components/editable-cell";
import { StatusPill } from "@/features/review/components/status-pill";
import { computeStatus } from "@/shared/lib/biomarker-status";
import { bloodTestRepository } from "@/shared/storage/blood-test-repository";
import { cn } from "@/shared/lib/utils";
import type { Biomarker } from "@/shared/types";

interface BiomarkerRowProps {
  biomarker: Biomarker;
}

function parseOptionalNumber(s: string): number | undefined {
  const trimmed = s.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : undefined;
}

export function BiomarkerRow({ biomarker }: BiomarkerRowProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const persistField = async (patch: Partial<Biomarker>) => {
    // Recompute status from the merged value/min/max.
    const merged = { ...biomarker, ...patch };
    const nextStatus = computeStatus(
      merged.value,
      merged.referenceMin,
      merged.referenceMax,
    );
    await bloodTestRepository.updateBiomarker(biomarker.id, {
      ...patch,
      status: nextStatus,
      userVerified: true,
    });
  };

  const handleName = (next: string) => {
    if (next === biomarker.name) return;
    if (!next.trim()) return;
    void persistField({ name: next.trim() });
  };

  const handleValue = (next: string) => {
    const parsed = parseOptionalNumber(next);
    if (parsed === undefined) return;
    if (parsed === biomarker.value) return;
    void persistField({ value: parsed });
  };

  const handleUnit = (next: string) => {
    if (next === biomarker.unit) return;
    if (!next.trim()) return;
    void persistField({ unit: next.trim() });
  };

  const handleMin = (next: string) => {
    const parsed = parseOptionalNumber(next);
    if (parsed === biomarker.referenceMin) return;
    void persistField({ referenceMin: parsed });
  };

  const handleMax = (next: string) => {
    const parsed = parseOptionalNumber(next);
    if (parsed === biomarker.referenceMax) return;
    void persistField({ referenceMax: parsed });
  };

  const handleDelete = async () => {
    await bloodTestRepository.deleteBiomarker(biomarker.id);
  };

  const showConfidenceWarning =
    !biomarker.userVerified &&
    (biomarker.confidence === "medium" || biomarker.confidence === "low");

  return (
    <tr className="border-t border-border align-top">
      <td className="py-2">
        <EditableCell
          value={biomarker.name}
          onCommit={handleName}
          ariaLabel="Biomarker name"
        />
      </td>
      <td className="py-2 font-mono text-sm tabular-nums">
        <EditableCell
          value={String(biomarker.value)}
          onCommit={handleValue}
          ariaLabel="Value"
          type="number"
          align="right"
        />
      </td>
      <td className="py-2 font-mono text-sm">
        <EditableCell
          value={biomarker.unit}
          onCommit={handleUnit}
          ariaLabel="Unit"
        />
      </td>
      <td className="py-2 font-mono text-sm tabular-nums">
        <div className="flex items-center gap-1">
          <EditableCell
            value={biomarker.referenceMin?.toString() ?? ""}
            onCommit={handleMin}
            ariaLabel="Reference minimum"
            type="number"
            align="right"
            placeholder="min"
          />
          <span className="text-muted-foreground">–</span>
          <EditableCell
            value={biomarker.referenceMax?.toString() ?? ""}
            onCommit={handleMax}
            ariaLabel="Reference maximum"
            type="number"
            align="right"
            placeholder="max"
          />
        </div>
      </td>
      <td className="py-2">
        <StatusPill status={biomarker.status} />
      </td>
      <td className="py-2">
        {showConfidenceWarning ? (
          <span
            className="inline-flex items-center gap-1 text-status-low"
            title={`AI confidence: ${biomarker.confidence} — please verify.`}
          >
            <AlertCircle size={14} strokeWidth={1.5} />
            <span className="text-caption text-[0.7rem] uppercase tracking-[0.08em]">
              {biomarker.confidence}
            </span>
          </span>
        ) : null}
      </td>
      <td className="py-2 text-right">
        {confirmDelete ? (
          <span className="inline-flex items-center gap-2 text-small">
            <span className="text-muted-foreground">Sure?</span>
            <button
              type="button"
              onClick={handleDelete}
              className={cn(
                "rounded-sm px-2 py-0.5 text-status-high transition-colors hover:bg-status-high-bg",
              )}
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-sm px-2 py-0.5 text-muted-foreground transition-colors hover:bg-muted"
            >
              Cancel
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            aria-label={`Delete ${biomarker.name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-status-high"
          >
            <Trash2 size={14} strokeWidth={1.25} />
          </button>
        )}
      </td>
    </tr>
  );
}
