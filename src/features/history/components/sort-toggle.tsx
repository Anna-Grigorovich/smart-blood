"use client";

import { ArrowUpDown } from "lucide-react";
import { useHistoryPreferences } from "@/shared/store";
import { cn } from "@/shared/lib/utils";

export function SortToggle() {
  const sort = useHistoryPreferences((s) => s.sort);
  const toggleSort = useHistoryPreferences((s) => s.toggleSort);

  return (
    <button
      type="button"
      onClick={toggleSort}
      className={cn(
        "inline-flex items-center gap-1.5 text-caption text-[0.7rem] font-medium uppercase tracking-[0.12em] text-muted-foreground",
        "transition-colors hover:text-foreground",
      )}
      aria-label={`Sort by ${sort === "newest" ? "newest" : "oldest"} first; click to toggle.`}
    >
      <ArrowUpDown size={12} strokeWidth={1.5} />
      {sort === "newest" ? "Newest first" : "Oldest first"}
    </button>
  );
}
