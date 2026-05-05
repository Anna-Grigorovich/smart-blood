import { PageHeader } from "@/shared/ui/custom/page-header";
import { UploadFlow } from "@/features/upload/components/upload-flow";

export default function UploadPage() {
  return (
    <>
      <PageHeader
        eyebrow="Step 01"
        title="Upload a blood test"
        subtitle="Drop a PDF, image, or CSV — we support most lab formats. We'll extract the biomarkers and let you review every value before saving."
      />
      <UploadFlow />
    </>
  );
}
