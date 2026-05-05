import type { ChatContextInput } from "@/features/chat/lib/schemas";

export const MAX_TESTS_IN_CONTEXT = 10;

interface FormattedTestEntry {
  id: string;
  date: string | null;
  uploaded: string;
  sourceFileName: string;
  notes?: string;
  biomarkers: Array<{
    name: string;
    value: number;
    unit: string;
    referenceMin?: number;
    referenceMax?: number;
    status: string;
  }>;
}

/**
 * Trims the user's history to the most recent `MAX_TESTS_IN_CONTEXT` tests
 * and keeps only the biomarkers belonging to those tests. Done before the
 * data ever reaches the system prompt to keep token usage bounded.
 */
export function trimContext(input: ChatContextInput): ChatContextInput {
  const sortedTests = [...input.tests].sort(
    (a, b) => (b.testDate ?? b.uploadedAt) - (a.testDate ?? a.uploadedAt),
  );
  const tests = sortedTests.slice(0, MAX_TESTS_IN_CONTEXT);
  const ids = new Set(tests.map((t) => t.id));
  const biomarkers = input.biomarkers.filter((b) => ids.has(b.testId));
  return { tests, biomarkers };
}

/** Formats a context object as a compact JSON string suitable for the prompt. */
export function formatContextForPrompt(input: ChatContextInput): string {
  const formatted: FormattedTestEntry[] = input.tests.map((test) => {
    const dateMs = test.testDate ?? null;
    return {
      id: test.id,
      date: dateMs ? new Date(dateMs).toISOString().slice(0, 10) : null,
      uploaded: new Date(test.uploadedAt).toISOString().slice(0, 10),
      sourceFileName: test.sourceFileName,
      ...(test.notes ? { notes: test.notes } : {}),
      biomarkers: input.biomarkers
        .filter((b) => b.testId === test.id)
        .map((b) => ({
          name: b.name,
          value: b.value,
          unit: b.unit,
          ...(b.referenceMin !== undefined ? { referenceMin: b.referenceMin } : {}),
          ...(b.referenceMax !== undefined ? { referenceMax: b.referenceMax } : {}),
          status: b.status,
        })),
    };
  });

  return JSON.stringify({ tests: formatted }, null, 2);
}

export interface ContextSummary {
  testCount: number;
  biomarkerCount: number;
  earliest: number | null;
  latest: number | null;
}

export function summarizeContext(input: ChatContextInput): ContextSummary {
  if (input.tests.length === 0) {
    return { testCount: 0, biomarkerCount: 0, earliest: null, latest: null };
  }
  let earliest: number | null = null;
  let latest: number | null = null;
  for (const t of input.tests) {
    const d = t.testDate ?? t.uploadedAt;
    if (earliest === null || d < earliest) earliest = d;
    if (latest === null || d > latest) latest = d;
  }
  return {
    testCount: input.tests.length,
    biomarkerCount: input.biomarkers.length,
    earliest,
    latest,
  };
}
