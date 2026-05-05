"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import { ArrowUpRight } from "lucide-react";
import { StatusPill } from "@/features/review/components/status-pill";
import { formatTickDate, formatTooltipDate, pickDateFormat, spanOf } from "@/features/trends/lib/format";
import type { BiomarkerSeries, SeriesPoint } from "@/features/trends/lib/trends-data";
import type { BiomarkerStatus } from "@/shared/types";
import { cn } from "@/shared/lib/utils";

interface TrendChartProps {
  series: BiomarkerSeries;
  /** Pixel height of the chart canvas (excluding header). */
  height?: number;
}

const STATUS_HEX: Record<BiomarkerStatus, string> = {
  normal: "var(--status-normal)",
  high: "var(--status-high)",
  low: "var(--status-low)",
  unknown: "var(--status-unknown)",
};

interface DotProps {
  cx?: number;
  cy?: number;
  payload?: SeriesPoint;
}

function StatusDotMarker({ cx, cy, payload }: DotProps) {
  if (cx === undefined || cy === undefined || !payload) return null;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={4}
      fill={STATUS_HEX[payload.status]}
      stroke="var(--surface)"
      strokeWidth={1.5}
    />
  );
}

function StatusActiveDotMarker({ cx, cy, payload }: DotProps) {
  if (cx === undefined || cy === undefined || !payload) return null;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={7}
      fill={STATUS_HEX[payload.status]}
      stroke="var(--surface)"
      strokeWidth={2}
    />
  );
}

interface ChartTooltipExtraProps {
  unit: string;
}

type ChartTooltipProps = Partial<TooltipContentProps<number, string>> & ChartTooltipExtraProps;

function ChartTooltip({ active, payload, unit }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload as SeriesPoint | undefined;
  if (!point) return null;
  return (
    <div
      className="min-w-[14rem] space-y-2 rounded-md border border-border bg-surface px-4 py-3"
      style={{ pointerEvents: "auto" }}
    >
      <p className="text-caption text-[0.7rem] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        {formatTooltipDate(point.date)}
      </p>
      <p className="flex items-baseline gap-1.5">
        <span className="font-mono text-2xl tabular-nums text-foreground">
          {point.value}
        </span>
        <span className="font-mono text-small text-muted-foreground">{unit}</span>
      </p>
      <div className="flex items-center justify-between gap-3 pt-1">
        {point.status !== "unknown" ? <StatusPill status={point.status} /> : <span />}
        <Link
          href={`/review/${point.testId}`}
          className="inline-flex items-center gap-1 text-caption text-[0.7rem] font-medium uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-foreground"
        >
          View test
          <ArrowUpRight size={12} strokeWidth={1.5} />
        </Link>
      </div>
    </div>
  );
}

export function TrendChart({ series, height = 288 }: TrendChartProps) {
  const data = series.points;

  const dateFormat = useMemo(() => pickDateFormat(spanOf(data)), [data]);

  const inRange = data.filter((p) => p.status === "normal").length;
  const outOfRange = data.filter((p) => p.status === "high" || p.status === "low").length;

  const hasReferenceBand =
    typeof series.referenceMin === "number" && typeof series.referenceMax === "number";

  // Pad Y domain so points + reference band sit comfortably with 8% headroom.
  const yDomain = useMemo<[number | string, number | string]>(() => {
    if (data.length === 0) return ["auto", "auto"];
    const values = [
      ...data.map((p) => p.value),
      ...(typeof series.referenceMin === "number" ? [series.referenceMin] : []),
      ...(typeof series.referenceMax === "number" ? [series.referenceMax] : []),
    ];
    const min = Math.min(...values);
    const max = Math.max(...values);
    const padding = Math.max((max - min) * 0.12, max === min ? Math.abs(max) * 0.05 || 1 : 0);
    return [min - padding, max + padding];
  }, [data, series.referenceMin, series.referenceMax]);

  return (
    <article className="space-y-4 rounded-md border border-border bg-surface p-5 md:p-6">
      <header className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-serif text-h3 text-foreground" title={series.name}>
            {series.name}
          </h3>
          <p className="font-mono text-small text-muted-foreground">{series.unit}</p>
        </div>
        <p className="shrink-0 text-caption text-[0.7rem] uppercase tracking-[0.12em] text-muted-foreground">
          {data.length} points
        </p>
      </header>

      <div style={{ width: "100%", height }}>
        <ResponsiveContainer>
          <LineChart
            data={data}
            margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              stroke="var(--border)"
              strokeDasharray="2 4"
              vertical={false}
            />

            {hasReferenceBand ? (
              <ReferenceArea
                y1={series.referenceMin}
                y2={series.referenceMax}
                fill="var(--status-normal)"
                fillOpacity={0.06}
                stroke="none"
                ifOverflow="extendDomain"
              />
            ) : null}

            {hasReferenceBand ? (
              <>
                <ReferenceLine
                  y={series.referenceMin}
                  stroke="var(--status-normal)"
                  strokeOpacity={0.35}
                  strokeDasharray="3 4"
                />
                <ReferenceLine
                  y={series.referenceMax}
                  stroke="var(--status-normal)"
                  strokeOpacity={0.35}
                  strokeDasharray="3 4"
                />
              </>
            ) : null}

            <XAxis
              dataKey="date"
              type="number"
              scale="time"
              domain={["dataMin", "dataMax"]}
              tickFormatter={(ts: number) => formatTickDate(ts, dateFormat)}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              tickLine={{ stroke: "var(--border)" }}
              axisLine={{ stroke: "var(--border)" }}
              minTickGap={32}
              padding={{ left: 12, right: 12 }}
            />
            <YAxis
              domain={yDomain}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              tickLine={{ stroke: "var(--border)" }}
              axisLine={{ stroke: "var(--border)" }}
              width={48}
              tickCount={5}
            />
            <Tooltip
              content={<ChartTooltip unit={series.unit} />}
              cursor={{ stroke: "var(--border)", strokeDasharray: "2 4" }}
              wrapperStyle={{ outline: "none" }}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke="var(--foreground)"
              strokeWidth={1.5}
              dot={<StatusDotMarker />}
              activeDot={<StatusActiveDotMarker />}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <footer className="flex flex-wrap gap-x-4 gap-y-1 text-small text-muted-foreground">
        <span>
          <span className="font-mono tabular-nums text-foreground">{data.length}</span> data
          points
        </span>
        {inRange > 0 ? (
          <span className={cn("text-status-normal")}>
            <span className="font-mono tabular-nums">{inRange}</span> in range
          </span>
        ) : null}
        {outOfRange > 0 ? (
          <span className="text-status-high">
            <span className="font-mono tabular-nums">{outOfRange}</span> out of range
          </span>
        ) : null}
      </footer>
    </article>
  );
}
