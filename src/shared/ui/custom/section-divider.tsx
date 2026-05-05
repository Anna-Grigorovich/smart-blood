import { cn } from "@/shared/lib/utils";

interface SectionDividerProps {
  label?: string;
  className?: string;
}

export function SectionDivider({ label, className }: SectionDividerProps) {
  if (!label) {
    return (
      <hr
        className={cn("my-16 h-px border-0 bg-border md:my-24", className)}
      />
    );
  }

  return (
    <div
      className={cn(
        "my-16 flex items-center gap-4 md:my-24",
        className,
      )}
    >
      <span className="h-px flex-1 bg-border" />
      <span className="text-caption text-[0.75rem] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </span>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}
