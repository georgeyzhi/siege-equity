import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, Portfolio, EquityToken, StockSnapshot } from '../types';

interface AppState {
  // Auth
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  logout: () => void;

  // Portfolio
  portfolio: Portfolio | null;
  setPortfolio: (portfolio: Portfolio | null) => void;

  // Market Data
  tokens: EquityToken[];
  setTokens: (tokens: EquityToken[]) => void;
  snapshots: StockSnapshot[];
  setSnapshots: (snapshots: StockSnapshot[]) => void;

  // UI State
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  selectedSymbol: string | null;
  setSelectedSymbol: (symbol: string | null) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      // Auth
      user: null,
      token: null,
      isAuthenticated: false,
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      setToken: (token) => set({ token }),
      logout: () => set({ user: null, token: null, isAuthenticated: false }),

      // Portfolio
      portfolio: null,
      setPortfolio: (portfolio) => set({ portfolio }),

      // Market Data
      tokens: [],
      setTokens: (tokens) => set({ tokens }),
      snapshots: [],
      setSnapshots: (snapshots) => set({ snapshots }),

      // UI State
      isDarkMode: true,
      toggleDarkMode: () => set((state) => ({ isDarkMode: !state.isDarkMode })),
      selectedSymbol: null,
      setSelectedSymbol: (selectedSymbol) => set({ selectedSymbol }),
      sidebarOpen: true,
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
    }),
    {
      name: 'tokenized-equity-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isDarkMode: state.isDarkMode,
      }),
    }
  )
);
