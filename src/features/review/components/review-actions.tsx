"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { bloodTestRepository } from "@/shared/storage/blood-test-repository";
import { cn } from "@/shared/lib/utils";

interface ReviewActionsProps {
  testId: string;
}

export function ReviewActions({ testId }: ReviewActionsProps) {
  const router = useRouter();
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSave = () => {
    // Pending edits flush via blur on the focused cell before navigation.
    router.push("/history");
  };

  const handleDiscard = async () => {
    setBusy(true);
    try {
      await bloodTestRepository.delete(testId);
      router.push("/upload");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-8 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-3">
        {confirmDiscard ? (
          <>
            <span className="text-small text-muted-foreground">
              This will permanently delete this test and its biomarkers.
            </span>
            <button
              type="button"
              onClick={handleDiscard}
              disabled={busy}
              className={cn(
                "inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-status-high",
                "transition-colors hover:bg-status-high-bg",
                "disabled:opacity-50",
              )}
            >
              Yes, discard
            </button>
            <button
              type="button"
              onClick={() => setConfirmDiscard(false)}
              className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDiscard(true)}
            className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-status-high"
          >
            Discard test
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={handleSave}
        className={cn(
          "inline-flex h-12 items-center justify-center gap-2 rounded-md px-6 text-sm font-medium",
          "bg-primary text-primary-foreground transition-colors hover:bg-primary/90",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
      >
        Save and continue
        <ArrowRight size={16} strokeWidth={1.5} />
      </button>
    </div>
  );
}
