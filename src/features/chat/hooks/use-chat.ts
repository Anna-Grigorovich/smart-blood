"use client";

import { useCallback, useEffect } from "react";
import { useChatStore } from "@/shared/store";
import { chatRepository } from "@/shared/storage/chat-repository";
import { bloodTestRepository } from "@/shared/storage/blood-test-repository";
import type { ChatMessage } from "@/shared/types";
import type { ChatContextInput } from "@/features/chat/lib/schemas";

interface ApiErrorBody {
  error?: string;
  code?: string;
}

async function loadContext(): Promise<ChatContextInput> {
  const [tests, biomarkers] = await Promise.all([
    bloodTestRepository.getAll(),
    bloodTestRepository.getAllBiomarkers(),
  ]);
  return { tests, biomarkers };
}

export function useChat() {
  const messages = useChatStore((s) => s.messages);
  const status = useChatStore((s) => s.status);
  const error = useChatStore((s) => s.error);
  const setMessages = useChatStore((s) => s.setMessages);
  const appendMessage = useChatStore((s) => s.appendMessage);
  const patchLastAssistant = useChatStore((s) => s.patchLastAssistant);
  const setStatus = useChatStore((s) => s.setStatus);
  const setError = useChatStore((s) => s.setError);
  const setAbort = useChatStore((s) => s.setAbort);
  const abort = useChatStore((s) => s.abort);

  // Restore conversation from Dexie on mount.
  useEffect(() => {
    let cancelled = false;
    chatRepository.getAllMessages().then((stored) => {
      if (cancelled) return;
      if (stored.length > 0) setMessages(stored);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      if (status === "sending" || status === "streaming") return;

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: trimmed,
        createdAt: Date.now(),
      };
      appendMessage(userMessage);
      await chatRepository.addMessage(userMessage);

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "",
        createdAt: Date.now(),
      };
      appendMessage(assistantMessage);

      setStatus("sending");
      setError(null);

      const controller = new AbortController();
      setAbort(controller);

      try {
        const context = await loadContext();
        const conversation = useChatStore
          .getState()
          .messages.filter((m) => m.role === "user" || m.content.length > 0)
          .map((m) => ({ role: m.role, content: m.content }));
        // Drop the empty assistant placeholder we just appended — server
        // expects the last message to be the user's question.
        const requestMessages = conversation
          .filter((m, i, arr) => !(m.role === "assistant" && i === arr.length - 1 && m.content === ""));

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: requestMessages, context }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          const body = (await res.json().catch(() => ({}))) as ApiErrorBody;
          throw new Error(body.error ?? `Request failed (${res.status})`);
        }

        setStatus("streaming");
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let acc = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          acc += decoder.decode(value, { stream: true });
          patchLastAssistant(acc);
        }
        acc += decoder.decode();
        patchLastAssistant(acc);

        const finalAssistant: ChatMessage = { ...assistantMessage, content: acc };
        await chatRepository.addMessage(finalAssistant);

        setStatus("idle");
      } catch (err) {
        const aborted =
          err instanceof DOMException && err.name === "AbortError";

        if (aborted) {
          // Persist whatever partial content arrived before the abort.
          const partial = useChatStore
            .getState()
            .messages.find((m) => m.id === assistantMessage.id);
          if (partial && partial.content.length > 0) {
            await chatRepository.addMessage(partial);
          } else {
            // Nothing useful — drop the empty assistant placeholder from UI.
            const cleaned = useChatStore
              .getState()
              .messages.filter((m) => m.id !== assistantMessage.id);
            setMessages(cleaned);
          }
          setStatus("idle");
        } else {
          const message = err instanceof Error ? err.message : "Something went wrong.";
          setError(message);
          setStatus("error");
        }
      } finally {
        setAbort(null);
      }
    },
    [
      status,
      appendMessage,
      patchLastAssistant,
      setMessages,
      setStatus,
      setError,
      setAbort,
    ],
  );

  const stop = useCallback(() => {
    abort?.abort();
  }, [abort]);

  const retry = useCallback(async () => {
    // Pop the failed assistant placeholder and re-send the last user message.
    const current = useChatStore.getState().messages;
    let lastUser: ChatMessage | undefined;
    for (let i = current.length - 1; i >= 0; i -= 1) {
      if (current[i].role === "user") {
        lastUser = current[i];
        break;
      }
    }
    if (!lastUser) return;
    const cleaned = current.filter(
      (m) => !(m.role === "assistant" && m.content === ""),
    );
    setMessages(cleaned);
    setError(null);
    await send(lastUser.content);
  }, [send, setMessages, setError]);

  const clear = useCallback(async () => {
    abort?.abort();
    await chatRepository.clearHistory();
    useChatStore.getState().reset();
  }, [abort]);

  return {
    messages,
    status,
    error,
    isBusy: status === "sending" || status === "streaming",
    send,
    stop,
    retry,
    clear,
  } as const;
}
