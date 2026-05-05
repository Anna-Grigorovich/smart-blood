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

/**
 * Column widths sum to 100%. Combined with `table-fixed` on the <table>,
 * this prevents cells from resizing when a static value is swapped for an
 * editable <input> (which otherwise carries a non-zero intrinsic min-width).
 */
function ColumnLayout() {
  return (
    <colgroup>
      <col style={{ width: "25%" }} />
      <col style={{ width: "10%" }} />
      <col style={{ width: "12%" }} />
      <col style={{ width: "20%" }} />
      <col style={{ width: "12%" }} />
      <col style={{ width: "13%" }} />
      <col style={{ width: "8%" }} />
    </colgroup>
  );
}

export function BiomarkerTable({ testId, biomarkers }: BiomarkerTableProps) {
  const [drafting, setDrafting] = useState(false);

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-md border border-border bg-surface">
        <table className="w-full table-fixed border-collapse text-left">
          <ColumnLayout />
          <thead>
            <tr className="text-caption text-[0.7rem] uppercase tracking-[0.1em] text-muted-foreground">
              <th className="py-3 pl-6 pr-2 font-medium">Name</th>
              <th className="px-2 py-3 text-right font-medium">Value</th>
              <th className="px-2 py-3 font-medium">Unit</th>
              <th className="px-2 py-3 font-medium">Reference</th>
              <th className="px-2 py-3 font-medium">Status</th>
              <th className="px-2 py-3 font-medium">Confidence</th>
              <th className="py-3 pl-2 pr-6 text-right font-medium" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {biomarkers.length === 0 && !drafting ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center">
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
