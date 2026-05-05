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
