import { create } from "zustand";

interface UIState {
  uploadInProgress: boolean;
  setUploadInProgress: (v: boolean) => void;
  activeTestId: string | null;
  setActiveTestId: (id: string | null) => void;
}

export const useAppStore = create<UIState>((set) => ({
  uploadInProgress: false,
  setUploadInProgress: (uploadInProgress) => set({ uploadInProgress }),
  activeTestId: null,
  setActiveTestId: (activeTestId) => set({ activeTestId }),
}));

/**
 * Editing session state for the review page.
 *
 * `pending` holds in-flight optimistic patches keyed by biomarker id, so the
 * UI can render the user's typed value immediately while a debounced write
 * to Dexie is on its way. `saving` is the count of debounce timers that
 * haven't fired yet — when it drops to 0, we know everything is persisted.
 */
interface ReviewSessionState {
  pending: Record<string, Record<string, unknown>>;
  saving: number;
  setPending: (id: string, patch: Record<string, unknown>) => void;
  clearPending: (id: string) => void;
  bumpSaving: (delta: number) => void;
  reset: () => void;
}

export const useReviewSession = create<ReviewSessionState>((set) => ({
  pending: {},
  saving: 0,
  setPending: (id, patch) =>
    set((state) => ({
      pending: {
        ...state.pending,
        [id]: { ...(state.pending[id] ?? {}), ...patch },
      },
    })),
  clearPending: (id) =>
    set((state) => {
      if (!state.pending[id]) return state;
      const { [id]: _omit, ...rest } = state.pending;
      void _omit;
      return { pending: rest };
    }),
  bumpSaving: (delta) => set((state) => ({ saving: Math.max(0, state.saving + delta) })),
  reset: () => set({ pending: {}, saving: 0 }),
}));

export type HistorySort = "newest" | "oldest";

interface HistoryPreferencesState {
  sort: HistorySort;
  setSort: (sort: HistorySort) => void;
  toggleSort: () => void;
}

export const useHistoryPreferences = create<HistoryPreferencesState>((set) => ({
  sort: "newest",
  setSort: (sort) => set({ sort }),
  toggleSort: () =>
    set((state) => ({ sort: state.sort === "newest" ? "oldest" : "newest" })),
}));

interface TrendsPreferencesState {
  /**
   * Selected biomarker keys, where each key is `${name}\0${unit}` (see
   * trackedKey helper). Stored in a Set for O(1) lookups; React doesn't
   * track Set mutations, so we always replace with a new Set on writes.
   */
  selected: Set<string>;
  toggle: (key: string) => void;
  setSelected: (keys: Iterable<string>) => void;
  clear: () => void;
  /** Search filter applied to the selector list. */
  search: string;
  setSearch: (search: string) => void;
}

export const useTrendsPreferences = create<TrendsPreferencesState>((set) => ({
  selected: new Set<string>(),
  toggle: (key) =>
    set((state) => {
      const next = new Set(state.selected);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return { selected: next };
    }),
  setSelected: (keys) => set({ selected: new Set(keys) }),
  clear: () => set({ selected: new Set() }),
  search: "",
  setSearch: (search) => set({ search }),
}));

import type { ChatMessage } from "@/shared/types";

export type ChatStatus = "idle" | "sending" | "streaming" | "retrying" | "error";

interface ChatSessionState {
  messages: ChatMessage[];
  status: ChatStatus;
  error: string | null;
  /** Set during streaming so the UI can offer a Stop button. */
  abort: AbortController | null;
  setMessages: (messages: ChatMessage[]) => void;
  appendMessage: (message: ChatMessage) => void;
  /** Replaces the last assistant message's content (used while streaming). */
  patchLastAssistant: (content: string) => void;
  setStatus: (status: ChatStatus) => void;
  setError: (error: string | null) => void;
  setAbort: (abort: AbortController | null) => void;
  reset: () => void;
}

export const useChatStore = create<ChatSessionState>((set) => ({
  messages: [],
  status: "idle",
  error: null,
  abort: null,
  setMessages: (messages) => set({ messages }),
  appendMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),
  patchLastAssistant: (content) =>
    set((state) => {
      const messages = [...state.messages];
      for (let i = messages.length - 1; i >= 0; i -= 1) {
        if (messages[i].role === "assistant") {
          messages[i] = { ...messages[i], content };
          break;
        }
      }
      return { messages };
    }),
  setStatus: (status) => set({ status }),
  setError: (error) => set({ error }),
  setAbort: (abort) => set({ abort }),
  reset: () =>
    set({ messages: [], status: "idle", error: null, abort: null }),
}));
