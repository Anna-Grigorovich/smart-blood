import { PageHeader } from "@/shared/ui/custom/page-header";
import { EmptyState } from "@/shared/ui/custom/empty-state";

export default function UploadPage() {
  return (
    <>
      <PageHeader
        eyebrow="Step 01"
        title="Upload a blood test"
        subtitle="Drop a PDF, image, or CSV. We'll extract the biomarkers and let you review every value before saving."
      />
      <EmptyState
        title="Coming soon"
        description="The upload flow lands in the next phase. You'll be able to drag in a file and watch Gemini do the parsing."
      />
    </>
  );
}
