import { PageHeader } from "@/shared/ui/custom/page-header";
import { EmptyState } from "@/shared/ui/custom/empty-state";

export default function HistoryPage() {
  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Your tests, in order"
        subtitle="Every test you've uploaded, sorted by date. Open one to review or revise the extracted values."
      />
      <EmptyState
        title="No tests yet"
        description="When you upload a result, it will appear here with its biomarkers and status flags."
      />
    </>
  );
}
