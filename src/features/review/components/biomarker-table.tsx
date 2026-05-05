"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { BiomarkerRow } from "@/features/review/components/biomarker-row";
import { DraftBiomarkerRow } from "@/features/review/components/draft-biomarker-row";
import { cn } from "@/shared/lib/utils";
import type { Biomarker } from "@/shared/types";

interface BiomarkerTableProps {
  testId: string;
  biomarkers: Biomarker[];
}

export function BiomarkerTable({ testId, biomarkers }: BiomarkerTableProps) {
  const [drafting, setDrafting] = useState(false);

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-md border border-border bg-surface">
        <table className="w-full text-left">
          <thead>
            <tr className="text-caption text-[0.7rem] uppercase tracking-[0.1em] text-muted-foreground">
              <th className="px-2 py-3 font-medium">Name</th>
              <th className="px-2 py-3 text-right font-medium">Value</th>
              <th className="px-2 py-3 font-medium">Unit</th>
              <th className="px-2 py-3 font-medium">Reference</th>
              <th className="px-2 py-3 font-medium">Status</th>
              <th className="px-2 py-3 font-medium">Confidence</th>
              <th className="px-2 py-3 text-right font-medium" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {biomarkers.length === 0 && !drafting ? (
              <tr>
                <td colSpan={7} className="px-2 py-12 text-center">
                  <p className="text-body text-muted-foreground">
                    No biomarkers yet — use the button below to add your first one.
                  </p>
                </td>
              </tr>
            ) : (
              biomarkers.map((b) => <BiomarkerRow key={b.id} biomarker={b} />)
            )}
            {drafting ? (
              <DraftBiomarkerRow
                testId={testId}
                onDismiss={() => setDrafting(false)}
              />
            ) : null}
          </tbody>
        </table>
      </div>
      {!drafting ? (
        <button
          type="button"
          onClick={() => setDrafting(true)}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-md border border-dashed border-border bg-surface px-4 text-sm font-medium text-muted-foreground",
            "transition-colors hover:border-foreground/40 hover:text-foreground",
          )}
        >
          <Plus size={14} strokeWidth={1.5} />
          Add biomarker
        </button>
      ) : (
        <p className="text-small text-muted-foreground">
          Fill in name, value, and unit — we'll save it as soon as you click outside the row. Press
          Esc to discard.
        </p>
      )}
    </div>
  );
}
