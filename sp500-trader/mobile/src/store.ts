/**
 * Global state management with Zustand
 */

import { create } from 'zustand';
import { TradingSignal, EngineStats, Stock, NotificationSettings, Position } from './types';

interface AppState {
  // Connection
  isConnected: boolean;
  serverUrl: string;

  // Engine stats
  stats: EngineStats | null;

  // Signals
  signals: TradingSignal[];
  activeSignals: TradingSignal[];

  // Watchlist
  watchlist: string[];

  // Stocks
  stocks: Stock[];

  // Positions (simulated/paper trading)
  positions: Position[];
  balance: number;
  todayPnL: number;

  // Settings
  notificationSettings: NotificationSettings;

  // Actions
  setConnected: (connected: boolean) => void;
  setServerUrl: (url: string) => void;
  setStats: (stats: EngineStats) => void;
  addSignal: (signal: TradingSignal) => void;
  setSignals: (signals: TradingSignal[]) => void;
  setActiveSignals: (signals: TradingSignal[]) => void;
  addToWatchlist: (symbol: string) => void;
  removeFromWatchlist: (symbol: string) => void;
  setStocks: (stocks: Stock[]) => void;
  setNotificationSettings: (settings: Partial<NotificationSettings>) => void;
  addPosition: (position: Position) => void;
  closePosition: (symbol: string) => void;
  updateBalance: (amount: number) => void;
}

export const useStore = create<AppState>((set, get) => ({
  // Initial state
  isConnected: false,
  serverUrl: 'http://localhost:3000', // Change to your server IP

  stats: null,

  signals: [],
  activeSignals: [],

  watchlist: ['AAPL', 'TSLA', 'NVDA', 'AMD', 'META', 'GOOGL', 'AMZN', 'MSFT'],

  stocks: [],

  positions: [],
  balance: 10000, // Starting paper trading balance
  todayPnL: 0,

  notificationSettings: {
    enablePush: true,
    enableSound: true,
    enableVibration: true,
    minSignalStrength: 'MODERATE',
    minConfidence: 60,
    watchlistOnly: false,
  },

  // Actions
  setConnected: (connected) => set({ isConnected: connected }),

  setServerUrl: (url) => set({ serverUrl: url }),

  setStats: (stats) => set({ stats }),

  addSignal: (signal) =>
    set((state) => ({
      signals: [signal, ...state.signals].slice(0, 100), // Keep last 100
    })),

  setSignals: (signals) => set({ signals }),

  setActiveSignals: (signals) => set({ activeSignals: signals }),

  addToWatchlist: (symbol) =>
    set((state) => ({
      watchlist: state.watchlist.includes(symbol)
        ? state.watchlist
        : [...state.watchlist, symbol],
    })),

  removeFromWatchlist: (symbol) =>
    set((state) => ({
      watchlist: state.watchlist.filter((s) => s !== symbol),
    })),

  setStocks: (stocks) => set({ stocks }),

  setNotificationSettings: (settings) =>
    set((state) => ({
      notificationSettings: { ...state.notificationSettings, ...settings },
    })),

  addPosition: (position) =>
    set((state) => ({
      positions: [...state.positions, position],
      balance: state.balance - position.entry * position.quantity,
    })),

  closePosition: (symbol) =>
    set((state) => {
      const position = state.positions.find((p) => p.symbol === symbol);
      if (!position) return state;

      const closedValue = position.entry * position.quantity + position.pnl;
      return {
        positions: state.positions.filter((p) => p.symbol !== symbol),
        balance: state.balance + closedValue,
        todayPnL: state.todayPnL + position.pnl,
      };
    }),

  updateBalance: (amount) =>
    set((state) => ({
      balance: state.balance + amount,
    })),
}));
