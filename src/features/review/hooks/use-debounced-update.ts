"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Returns a stable function that schedules `onCommit(value)` after `delay` ms,
 * coalescing rapid invocations into the latest value. `flush` runs any pending
 * commit immediately. Pending commits are also flushed on unmount, so we don't
 * lose a half-typed change.
 */
export function useDebouncedCommit<T>(
  onCommit: (value: T) => void,
  delay = 500,
) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const valueRef = useRef<T | null>(null);
  const onCommitRef = useRef(onCommit);

  useEffect(() => {
    onCommitRef.current = onCommit;
  }, [onCommit]);

  const flush = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (valueRef.current !== null) {
      const value = valueRef.current;
      valueRef.current = null;
      onCommitRef.current(value);
    }
  }, []);

  const schedule = useCallback(
    (value: T) => {
      valueRef.current = value;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        if (valueRef.current !== null) {
          const v = valueRef.current;
          valueRef.current = null;
          onCommitRef.current(v);
        }
      }, delay);
    },
    [delay],
  );

  useEffect(() => () => flush(), [flush]);

  return { schedule, flush } as const;
}
