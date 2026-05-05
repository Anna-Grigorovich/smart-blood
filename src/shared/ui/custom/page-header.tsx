import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-col gap-6 pb-12 md:flex-row md:items-end md:justify-between md:pb-16",
        className,
      )}
    >
      <div className="max-w-[40rem] space-y-3">
        {eyebrow ? (
          <p className="text-caption text-[0.75rem] font-medium uppercase tracking-[0.12em] text-accent">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-serif text-h1 text-foreground">{title}</h1>
        {subtitle ? (
          <p className="text-body-lg text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-3">{actions}</div> : null}
    </header>
  );
}
