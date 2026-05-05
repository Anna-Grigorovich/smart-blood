import { format } from "date-fns";
import { Stat } from "@/shared/ui/custom/stat";
import type { Biomarker, BloodTest } from "@/shared/types";

interface ReviewSummaryProps {
  test: BloodTest;
  biomarkers: Biomarker[];
}

export function ReviewSummary({ test, biomarkers }: ReviewSummaryProps) {
  const counts = biomarkers.reduce(
    (acc, b) => {
      acc[b.status] += 1;
      return acc;
    },
    { normal: 0, high: 0, low: 0, unknown: 0 },
  );

  const testDateLabel = test.testDate
    ? format(new Date(test.testDate), "MMM d, yyyy")
    : "—";

  return (
    <section className="grid grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-5">
      <Stat label="Total" value={biomarkers.length} />
      <Stat label="Normal" value={counts.normal} status="normal" />
      <Stat label="High" value={counts.high} status="high" />
      <Stat label="Low" value={counts.low} status="low" />
      <Stat label="Unknown" value={counts.unknown} status="unknown" />
      <div className="col-span-2 flex flex-col gap-2 border-t border-border pt-4 md:col-span-5 md:flex-row md:items-center md:justify-between">
        <p className="text-small text-muted-foreground">
          Source:{" "}
          <span className="text-foreground">{test.sourceFileName}</span>
        </p>
        <p className="text-small text-muted-foreground">
          Test date: <span className="text-foreground">{testDateLabel}</span>
        </p>
        <p className="text-small text-muted-foreground">
          Uploaded:{" "}
          <span className="text-foreground">
            {format(new Date(test.uploadedAt), "MMM d, yyyy 'at' h:mm a")}
          </span>
        </p>
      </div>
    </section>
  );
}
