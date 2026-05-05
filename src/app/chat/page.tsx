import { PageHeader } from "@/shared/ui/custom/page-header";
import { EmptyState } from "@/shared/ui/custom/empty-state";

export default function ChatPage() {
  return (
    <>
      <PageHeader
        eyebrow="Conversation"
        title="Ask about your results"
        subtitle="Chat with an assistant that has the context of your latest biomarkers. Informational only — never a substitute for a clinician."
      />
      <EmptyState
        title="Chat is being wired up"
        description="The streaming Gemini conversation, with your biomarkers as context and a visible medical disclaimer, arrives in a later phase."
      />
    </>
  );
}
