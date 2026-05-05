import { PageHeader } from "@/shared/ui/custom/page-header";
import { EmptyState } from "@/shared/ui/custom/empty-state";

export default function TrendsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Over time"
        title="See the longer arc"
        subtitle="Track each biomarker across uploads. Reference ranges are drawn from your own labs, never assumed."
      />
      <EmptyState
        title="Trends need at least two tests"
        description="Once you have a second upload with the same biomarker and unit, it will appear here as a time-series."
      />
    </>
  );
}
