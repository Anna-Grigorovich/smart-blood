"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/shared/storage/db";
import { useTrendsPreferences } from "@/shared/store";
import { PageHeader } from "@/shared/ui/custom/page-header";
import { EmptyState } from "@/shared/ui/custom/empty-state";
import { Skeleton } from "@/shared/ui/skeleton";
import { BiomarkerSelector } from "@/features/trends/components/biomarker-selector";
import { TrendChart } from "@/features/trends/components/trend-chart";
import {
  computeBiomarkerSeries,
  computeTrendableBiomarkers,
  parseTrackedKey,
  trackedKey,
} from "@/features/trends/lib/trends-data";
import { cn } from "@/shared/lib/utils";
import type { Biomarker, BloodTest } from "@/shared/types";

export function TrendsFlow() {
  const tests = useLiveQuery(() => db.bloodTests.toArray(), []);
  const biomarkers = useLiveQuery(() => db.biomarkers.toArray(), []);

  const isLoading = tests === undefined || biomarkers === undefined;

  if (isLoading) {
    return (
      <>
        <PageHeader
          eyebrow="Step 04"
          title="Biomarker trends"
          subtitle="Track changes in your biomarkers over time. Select metrics to compare."
        />
        <TrendsSkeleton />
      </>
    );
  }

  return <TrendsLoaded tests={tests} biomarkers={biomarkers} />;
}

interface TrendsLoadedProps {
  tests: BloodTest[];
  biomarkers: Biomarker[];
}

function TrendsLoaded({ tests, biomarkers }: TrendsLoadedProps) {
  const selected = useTrendsPreferences((s) => s.selected);
  const setSelected = useTrendsPreferences((s) => s.setSelected);

  const trendable = useMemo(
    () => computeTrendableBiomarkers(tests, biomarkers),
    [tests, biomarkers],
  );

  // First-load default selection: top 3 (sorted by status: out-of-range first).
  useEffect(() => {
    if (selected.size > 0) return;
    if (trendable.length === 0) return;
    setSelected(trendable.slice(0, Math.min(3, trendable.length)).map(trackedKey));
    // We only seed once when there's nothing selected — leave intact afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trendable.length]);

  if (tests.length < 2) {
    return (
      <>
        <PageHeader
          eyebrow="Step 04"
          title="Biomarker trends"
          subtitle="Track changes in your biomarkers over time. Select metrics to compare."
        />
        <EmptyState
          title="Not enough data yet"
          description={`Upload at least 2 blood tests with overlapping biomarkers to see trends. You currently have ${tests.length} test${tests.length === 1 ? "" : "s"}.`}
          action={
            <Link
              href="/upload"
              className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Upload another test
            </Link>
          }
        />
      </>
    );
  }

  if (trendable.length === 0) {
    return (
      <>
        <PageHeader
          eyebrow="Step 04"
          title="Biomarker trends"
          subtitle="Track changes in your biomarkers over time. Select metrics to compare."
        />
        <EmptyState
          title="No comparable biomarkers"
          description="Your tests don't share any biomarkers with the same units. Upload tests from the same lab — or with overlapping panels — to start a trend."
          action={
            <Link
              href="/upload"
              className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Upload another test
            </Link>
          }
        />
      </>
    );
  }

  const selectedSeries = Array.from(selected)
    .map((key) => parseTrackedKey(key))
    .map(({ name, unit }) => computeBiomarkerSeries(tests, biomarkers, name, unit))
    .filter((s) => s.points.length >= 2);

  const single = selectedSeries.length === 1;
  const empty = selectedSeries.length === 0;

  return (
    <>
      <PageHeader
        eyebrow="Step 04"
        title="Biomarker trends"
        subtitle="Track changes in your biomarkers over time. Select metrics to compare."
      />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">
        <BiomarkerSelector biomarkers={trendable} />

        <section className="min-w-0 space-y-4">
          {empty ? (
            <div
              className={cn(
                "flex min-h-[320px] items-center justify-center rounded-md border border-dashed border-border bg-surface px-8 py-16 text-center",
              )}
            >
              <p className="text-body text-muted-foreground">
                Select biomarkers from the list to chart their values over time.
              </p>
            </div>
          ) : (
            <div
              className={cn(
                "grid gap-6",
                single ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-2",
              )}
            >
              {selectedSeries.map((series) => (
                <TrendChart
                  key={trackedKey(series)}
                  series={series}
                  height={single ? 384 : 256}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function TrendsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="space-y-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-9 w-full" />
        <ul className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <li
              key={i}
              className="flex items-center gap-3 rounded-md border border-border bg-surface px-3 py-2.5"
            >
              <Skeleton className="h-4 w-4 rounded-sm" />
              <div className="flex-1 space-y-1">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-2.5 w-16" />
              </div>
            </li>
          ))}
        </ul>
      </aside>
      <div className="space-y-4">
        <Skeleton className="h-[384px] w-full rounded-md" />
      </div>
    </div>
  );
}
