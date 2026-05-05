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
