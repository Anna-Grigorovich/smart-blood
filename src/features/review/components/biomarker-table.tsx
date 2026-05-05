"use client";

import { BiomarkerRow } from "@/features/review/components/biomarker-row";
import { AddBiomarkerRow } from "@/features/review/components/add-biomarker-row";
import type { Biomarker } from "@/shared/types";

interface BiomarkerTableProps {
  testId: string;
  biomarkers: Biomarker[];
}

export function BiomarkerTable({ testId, biomarkers }: BiomarkerTableProps) {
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
            {biomarkers.length === 0 ? (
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
          </tbody>
        </table>
      </div>
      <AddBiomarkerRow testId={testId} />
    </div>
  );
}
