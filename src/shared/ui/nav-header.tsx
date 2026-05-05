"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/shared/lib/utils";
import { Wordmark } from "@/shared/ui/custom/wordmark";

const links = [
  { href: "/upload", label: "Upload" },
  { href: "/history", label: "History" },
  { href: "/trends", label: "Trends" },
  { href: "/chat", label: "Chat" },
] as const;

export function NavHeader() {
  const pathname = usePathname();

  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex h-20 max-w-[1200px] items-center justify-between px-6 md:px-12 lg:px-20">
        <Link
          href="/upload"
          className="group flex items-center gap-3 text-foreground"
        >
          <Wordmark className="transition-opacity group-hover:opacity-80" />
          <span className="font-serif text-2xl leading-none tracking-tight">
            Smart Blood
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          {links.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "relative px-3 py-2 text-caption text-[0.75rem] font-medium uppercase",
                  "tracking-[0.12em]",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {link.label}
                <span
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute inset-x-3 -bottom-0 h-px origin-left",
                    "bg-accent transition-transform duration-200",
                    active ? "scale-x-100" : "scale-x-0",
                  )}
                />
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
