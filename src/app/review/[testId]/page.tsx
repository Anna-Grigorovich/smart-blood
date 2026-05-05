import { ReviewFlow } from "@/features/review/components/review-flow";

interface ReviewPageProps {
  params: Promise<{ testId: string }>;
}

export default async function ReviewPage({ params }: ReviewPageProps) {
  const { testId } = await params;
  return <ReviewFlow testId={testId} />;
}
