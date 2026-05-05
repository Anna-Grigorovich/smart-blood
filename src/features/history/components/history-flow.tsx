"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/shared/storage/db";
import { useHistoryPreferences } from "@/shared/store";
import { PageHeader } from "@/shared/ui/custom/page-header";
import { SectionDivider } from "@/shared/ui/custom/section-divider";
import { EmptyState } from "@/shared/ui/custom/empty-state";
import { Skeleton } from "@/shared/ui/skeleton";
import { TestCard } from "@/features/history/components/test-card";
import { HistoryStats } from "@/features/history/components/history-stats";
import { SortToggle } from "@/features/history/components/sort-toggle";
import {
  buildBreakdownMap,
  computeHistoryStats,
  sortTests,
} from "@/features/history/lib/aggregate";

export function HistoryFlow() {
  const tests = useLiveQuery(() => db.bloodTests.toArray(), []);
  const biomarkers = useLiveQuery(() => db.biomarkers.toArray(), []);
  const sort = useHistoryPreferences((s) => s.sort);

  const isLoading = tests === undefined || biomarkers === undefined;

  if (isLoading) {
    return (
      <>
        <PageHeader
          eyebrow="Step 03"
          title="Your test history"
          subtitle="Review every blood test you've uploaded. Click a test to view biomarkers and trends."
        />
        <HistorySkeleton />
      </>
    );
  }

  const stats = computeHistoryStats(tests, biomarkers);

  if (tests.length === 0) {
    return (
      <>
        <PageHeader
          eyebrow="Step 03"
          title="Your test history"
          subtitle="Review every blood test you've uploaded. Click a test to view biomarkers and trends."
        />
        <EmptyState
          title="No tests yet"
          description="Upload your first blood test to start tracking biomarkers over time."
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

  const breakdownMap = buildBreakdownMap(biomarkers);
  const sorted = sortTests(tests, sort);
  const emptyBreakdown = { total: 0, normal: 0, high: 0, low: 0, unknown: 0 } as const;

  return (
    <>
      <PageHeader
        eyebrow="Step 03"
        title="Your test history"
        subtitle="Review every blood test you've uploaded. Click a test to view biomarkers and trends."
      />
      <div className="space-y-12">
        <HistoryStats stats={stats} />
        <SectionDivider />
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-caption text-[0.7rem] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              {tests.length} {tests.length === 1 ? "test" : "tests"}
            </h2>
            <SortToggle />
          </div>
          <ul className="space-y-3">
            {sorted.map((test) => (
              <li key={test.id}>
                <TestCard
                  test={test}
                  breakdown={breakdownMap.get(test.id) ?? emptyBreakdown}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}

function HistorySkeleton() {
  return (
    <div className="space-y-12">
      <div className="grid grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="space-y-3 border-t border-border pt-4">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-7 w-24" />
          </div>
        ))}
      </div>
      <ul className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <li
            key={i}
            className="rounded-md border border-border bg-surface px-6 py-6"
          >
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="space-y-2">
                <Skeleton className="h-7 w-48" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-64" />
              </div>
              <Skeleton className="h-9 w-24" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
