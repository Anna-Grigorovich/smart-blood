"use client";

import { format } from "date-fns";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import { TypingIndicator } from "@/features/chat/components/typing-indicator";
import { cn } from "@/shared/lib/utils";
import type { ChatMessage as ChatMessageType } from "@/shared/types";

const markdownComponents: Components = {
  p: ({ children }) => <p className="text-body leading-relaxed">{children}</p>,
  strong: ({ children }) => (
    <strong className="font-semibold text-foreground">{children}</strong>
  ),
  em: ({ children }) => <em className="italic text-muted-foreground">{children}</em>,
  ul: ({ children }) => (
    <ul className="list-disc space-y-1 pl-5 text-body">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal space-y-1 pl-5 text-body">{children}</ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-border pl-4 text-muted-foreground">
      {children}
    </blockquote>
  ),
  code: ({ children, className }) => {
    const isBlock = className?.includes("language-");
    if (isBlock) {
      return (
        <code className={cn("block rounded-md bg-muted/60 p-3 font-mono text-sm", className)}>
          {children}
        </code>
      );
    }
    return (
      <code className="rounded-sm bg-muted/60 px-1 py-0.5 font-mono text-[0.85em]">
        {children}
      </code>
    );
  },
  h1: ({ children }) => (
    <h3 className="font-serif text-h3 text-foreground">{children}</h3>
  ),
  h2: ({ children }) => (
    <h4 className="font-serif text-h3 text-foreground">{children}</h4>
  ),
  h3: ({ children }) => (
    <h5 className="font-serif text-xl text-foreground">{children}</h5>
  ),
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-accent underline-offset-4 hover:underline"
    >
      {children}
    </a>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full border-collapse text-small">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-border bg-muted/40 px-3 py-2 text-left font-medium">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-border px-3 py-2 last:border-b-0">{children}</td>
  ),
};

interface ChatMessageProps {
  message: ChatMessageType;
  /** Inline note shown beside the typing indicator while the message is empty. */
  pendingLabel?: string;
}

export function ChatMessage({ message, pendingLabel }: ChatMessageProps) {
  const isUser = message.role === "user";
  const isPending = !isUser && message.content.length === 0;

  return (
    <div
      className={cn(
        "flex animate-[fade-in_240ms_ease-out_both] gap-3",
        isUser ? "justify-end" : "justify-start",
      )}
    >
      <div className={cn("flex max-w-[42rem] flex-col gap-1.5", isUser && "items-end")}>
        {isUser ? (
          <div className="rounded-md bg-muted px-4 py-3 text-body text-foreground">
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </div>
        ) : (
          <div className="space-y-3 text-body text-foreground">
            {isPending ? (
              <div className="flex items-center gap-3">
                <TypingIndicator />
                {pendingLabel ? (
                  <span className="text-small italic text-muted-foreground">
                    {pendingLabel}
                  </span>
                ) : null}
              </div>
            ) : (
              <ReactMarkdown components={markdownComponents}>
                {message.content}
              </ReactMarkdown>
            )}
          </div>
        )}
        <p className="px-1 text-caption text-[0.7rem] uppercase tracking-[0.1em] text-muted-foreground/70">
          {format(new Date(message.createdAt), "h:mm a")}
        </p>
      </div>
    </div>
  );
}
