"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/shared/storage/db";
import { BiomarkerTable } from "@/features/review/components/biomarker-table";
import { ReviewSummary } from "@/features/review/components/review-summary";
import { ReviewActions } from "@/features/review/components/review-actions";
import { PageHeader } from "@/shared/ui/custom/page-header";
import { EmptyState } from "@/shared/ui/custom/empty-state";
import { Skeleton } from "@/shared/ui/skeleton";

interface ReviewFlowProps {
  testId: string;
}

export function ReviewFlow({ testId }: ReviewFlowProps) {
  const test = useLiveQuery(() => db.bloodTests.get(testId), [testId]);

  // useLiveQuery returns undefined while loading, then the value (which can
  // also be undefined if the row genuinely doesn't exist). We need both signals.
  // Sort by createdAt so newly-added biomarkers append to the end of the
  // table; rows persisted before createdAt existed (?? 0) sort first while
  // preserving their relative Dexie order.
  const biomarkers = useLiveQuery(
    () =>
      db.biomarkers
        .where("testId")
        .equals(testId)
        .toArray()
        .then((rows) => rows.sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))),
    [testId],
  );

  // Initial load — both queries still resolving.
  if (test === undefined && biomarkers === undefined) {
    return <ReviewSkeleton />;
  }

  // Test not found.
  if (test === undefined && biomarkers !== undefined) {
    // Re-check: useLiveQuery can transiently return undefined for `get`. If
    // biomarkers came back as an empty array we treat it as "no test exists".
    return <NotFound />;
  }

  if (!test) {
    return <NotFound />;
  }

  const list = biomarkers ?? [];

  return (
    <>
      <PageHeader
        eyebrow="Step 02"
        title="Review biomarkers"
        subtitle="Click any cell to edit. Status updates automatically. Changes save as you type."
      />
      <div className="space-y-12">
        <ReviewSummary test={test} biomarkers={list} />
        <BiomarkerTable testId={testId} biomarkers={list} />
        <ReviewActions testId={testId} />
      </div>
    </>
  );
}

function ReviewSkeleton() {
  return (
    <>
      <PageHeader title="Review biomarkers" />
      <div className="space-y-8">
        <div className="grid grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-3 border-t border-border pt-4">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-7 w-12" />
            </div>
          ))}
        </div>
        <div className="rounded-md border border-border bg-surface p-4">
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 py-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-5 w-16 rounded-sm" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function NotFound() {
  return (
    <>
      <PageHeader title="Review biomarkers" />
      <EmptyState
        title="We couldn't find that test"
        description="It may have been deleted, or the link is wrong."
        action={
          <Link
            href="/upload"
            className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Upload a test
          </Link>
        }
      />
    </>
  );
}
