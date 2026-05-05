import { format, differenceInDays } from "date-fns";

/**
 * Picks an axis-tick format that suits the time span of the series.
 * Short range (≤ 90 days) → "MMM d"; longer → "MMM yyyy".
 */
export function pickDateFormat(spanMs: number): string {
  const days = spanMs / (1000 * 60 * 60 * 24);
  return days <= 90 ? "MMM d" : "MMM yyyy";
}

export function formatTickDate(timestamp: number, formatStr: string): string {
  return format(new Date(timestamp), formatStr);
}

export function formatTooltipDate(timestamp: number): string {
  return format(new Date(timestamp), "MMM d, yyyy");
}

export function spanOf(points: { date: number }[]): number {
  if (points.length < 2) return 0;
  return points[points.length - 1].date - points[0].date;
}

export function spanInDays(points: { date: number }[]): number {
  if (points.length < 2) return 0;
  return differenceInDays(
    new Date(points[points.length - 1].date),
    new Date(points[0].date),
  );
}
