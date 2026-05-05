import { format } from "date-fns";
import { Stat } from "@/shared/ui/custom/stat";
import type { HistoryStats as HistoryStatsType } from "@/features/history/lib/aggregate";

export function HistoryStats({ stats }: { stats: HistoryStatsType }) {
  const latestLabel = stats.latestDate
    ? format(new Date(stats.latestDate), "MMM d, yyyy")
    : "—";

  return (
    <section className="grid grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-3">
      <Stat label="Tests" value={stats.testCount} />
      <Stat label="Biomarkers" value={stats.biomarkerCount} />
      <Stat label="Latest test" value={latestLabel} />
    </section>
  );
}
