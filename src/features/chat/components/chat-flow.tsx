"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { AlertCircle, Eraser, RotateCcw } from "lucide-react";
import { db } from "@/shared/storage/db";
import { PageHeader } from "@/shared/ui/custom/page-header";
import { EmptyState } from "@/shared/ui/custom/empty-state";
import { ChatInput } from "@/features/chat/components/chat-input";
import { ChatMessage } from "@/features/chat/components/chat-message";
import { DisclaimerBanner } from "@/features/chat/components/disclaimer-banner";
import { WelcomeState } from "@/features/chat/components/welcome-state";
import { useChat } from "@/features/chat/hooks/use-chat";
import { cn } from "@/shared/lib/utils";

export function ChatFlow() {
  const tests = useLiveQuery(() => db.bloodTests.toArray(), []);
  const biomarkers = useLiveQuery(() => db.biomarkers.toArray(), []);
  const { messages, status, error, isBusy, send, stop, retry, clear } = useChat();

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  // Auto-scroll on new content.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  // Cmd/Ctrl+K to focus the input from anywhere on the page.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const isLoadingData = tests === undefined || biomarkers === undefined;

  const counts = useMemo(
    () => ({
      tests: tests?.length ?? 0,
      biomarkers: biomarkers?.length ?? 0,
    }),
    [tests, biomarkers],
  );

  if (isLoadingData) {
    return (
      <>
        <PageHeader
          eyebrow="Step 05"
          title="Ask about your data"
          subtitle="Your test history is the context. Ask anything."
        />
      </>
    );
  }

  const hasNoTests = counts.tests === 0;

  return (
    <>
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <PageHeader
          eyebrow="Step 05"
          title="Ask about your data"
          subtitle="Your test history is the context. Ask anything."
        />
        {messages.length > 0 ? (
          confirmClear ? (
            <div className="flex items-center gap-2 pt-2">
              <span className="text-small text-muted-foreground">Clear all messages?</span>
              <button
                type="button"
                onClick={async () => {
                  await clear();
                  setConfirmClear(false);
                }}
                className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-status-high transition-colors hover:bg-status-high-bg"
              >
                Yes, clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex h-9 items-center gap-2 self-start rounded-md px-3 text-caption text-[0.7rem] font-medium uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-foreground"
            >
              <Eraser size={12} strokeWidth={1.5} />
              Clear conversation
            </button>
          )
        ) : null}
      </div>

      {hasNoTests ? (
        <EmptyState
          title="Upload a test first"
          description="The chat assistant works from your blood-test history — there's nothing to talk about until you upload some data."
          action={
            <Link
              href="/upload"
              className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Upload a test
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-6">
          <DisclaimerBanner />

          <div
            className={cn(
              "min-h-[24rem] space-y-8 rounded-md",
              messages.length === 0 ? "p-1" : "py-2",
            )}
          >
            {messages.length === 0 ? (
              <WelcomeState
                testCount={counts.tests}
                biomarkerCount={counts.biomarkers}
                onAsk={(q) => send(q)}
                disabled={isBusy}
              />
            ) : (
              <>
                {messages.map((m, i) => (
                  <ChatMessage
                    key={m.id}
                    message={m}
                    pendingLabel={
                      i === messages.length - 1 && status === "retrying"
                        ? "Service is busy, retrying…"
                        : undefined
                    }
                  />
                ))}
              </>
            )}
            <div ref={messagesEndRef} />
          </div>

          {status === "error" && error ? (
            <div className="flex flex-col gap-3 rounded-md border border-status-high/40 bg-status-high-bg p-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3">
                <AlertCircle
                  size={18}
                  strokeWidth={1.5}
                  className="mt-0.5 shrink-0 text-status-high"
                />
                <p className="text-small text-foreground">{error}</p>
              </div>
              <button
                type="button"
                onClick={retry}
                className="inline-flex h-9 shrink-0 items-center gap-2 self-start rounded-md border border-border bg-surface px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                <RotateCcw size={14} strokeWidth={1.5} />
                Try again
              </button>
            </div>
          ) : null}

          <div className="sticky bottom-4 z-10">
            <ChatInput
              ref={inputRef}
              onSend={send}
              onStop={stop}
              busy={isBusy}
              disabled={hasNoTests}
            />
          </div>
        </div>
      )}
    </>
  );
}
