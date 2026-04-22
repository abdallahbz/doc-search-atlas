import { create } from 'zustand';

type Toast = {
  id: string;
  title: string;
  description?: string;
  tone?: 'success' | 'error' | 'info';
};

type SearchHistoryItem = {
  query: string;
  createdAt: string;
};

type UiState = {
  showScores: boolean;
  showTermScores: boolean;
  showDebugPanel: boolean;
  searchHistory: SearchHistoryItem[];
  bookmarks: string[];
  toasts: Toast[];
  toggleScores: () => void;
  toggleTermScores: () => void;
  toggleDebugPanel: () => void;
  addSearchHistory: (query: string) => void;
  toggleBookmark: (id: string) => void;
  pushToast: (toast: Omit<Toast, 'id'>) => void;
  dismissToast: (id: string) => void;
};

const STORAGE_KEY = 'document-search-ui';

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }
    return JSON.parse(raw) as Partial<UiState>;
  } catch {
    return {};
  }
}

export const useUiStore = create<UiState>((set, get) => ({
  showScores: true,
  showTermScores: true,
  showDebugPanel: false,
  searchHistory: loadPersistedState().searchHistory ?? [],
  bookmarks: loadPersistedState().bookmarks ?? [],
  toasts: [],
  toggleScores: () => set((state) => ({ showScores: !state.showScores })),
  toggleTermScores: () => set((state) => ({ showTermScores: !state.showTermScores })),
  toggleDebugPanel: () => set((state) => ({ showDebugPanel: !state.showDebugPanel })),
  clearSearchHistory: () =>
    set((state) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...loadPersistedState(), searchHistory: [], bookmarks: state.bookmarks }));
      return { searchHistory: [] };
    }),
  addSearchHistory: (query) =>
    set((state) => {
      const next = [{ query, createdAt: new Date().toISOString() }, ...state.searchHistory.filter((item) => item.query !== query)].slice(0, 8);
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...loadPersistedState(), searchHistory: next, bookmarks: state.bookmarks }));
      return { searchHistory: next };
    }),
  toggleBookmark: (id) =>
    set((state) => {
      const bookmarks = state.bookmarks.includes(id)
        ? state.bookmarks.filter((value) => value !== id)
        : [...state.bookmarks, id];
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...loadPersistedState(), searchHistory: state.searchHistory, bookmarks }));
      return { bookmarks };
    }),
  pushToast: (toast) =>
    set((state) => ({
      toasts: [...state.toasts, { ...toast, id: crypto.randomUUID() }],
    })),
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
}));
