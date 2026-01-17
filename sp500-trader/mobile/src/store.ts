/**
 * Global state management with Zustand
 * Self-contained - no server connection needed
 */

import { create } from 'zustand';
import { TradingSignal, EngineStats, Stock, NotificationSettings, Position } from './types';

interface AppState {
  // Engine state (local)
  isScanning: boolean;
  scanProgress: { current: number; total: number };
  lastScanTime: Date | null;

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
  setScanning: (scanning: boolean) => void;
  setScanProgress: (current: number, total: number) => void;
  setLastScanTime: (time: Date) => void;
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
  sellShares: (symbol: string, quantity: number, sellPrice: number) => void;
  updatePosition: (symbol: string, updates: Partial<Position>) => void;
  updateBalance: (amount: number) => void;
  clearSignals: () => void;
}

export const useStore = create<AppState>((set, get) => ({
  // Initial state
  isScanning: false,
  scanProgress: { current: 0, total: 0 },
  lastScanTime: null,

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
  setScanning: (scanning) => set({ isScanning: scanning }),

  setScanProgress: (current, total) => set({ scanProgress: { current, total } }),

  setLastScanTime: (time) => set({ lastScanTime: time }),

  setStats: (stats) => set({ stats }),

  clearSignals: () => set({ signals: [], activeSignals: [] }),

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

  sellShares: (symbol, quantity, sellPrice) =>
    set((state) => {
      const position = state.positions.find((p) => p.symbol === symbol);
      if (!position) return state;

      const sharesToSell = Math.min(quantity, position.quantity);
      const saleProceeds = sharesToSell * sellPrice;
      const costBasis = sharesToSell * position.entry;
      const profitLoss = saleProceeds - costBasis;

      if (sharesToSell >= position.quantity) {
        // Closing entire position
        return {
          positions: state.positions.filter((p) => p.symbol !== symbol),
          balance: state.balance + saleProceeds,
          todayPnL: state.todayPnL + profitLoss,
        };
      } else {
        // Partial sell
        return {
          positions: state.positions.map((p) =>
            p.symbol === symbol
              ? { ...p, quantity: p.quantity - sharesToSell, pnl: p.pnl + profitLoss }
              : p
          ),
          balance: state.balance + saleProceeds,
          todayPnL: state.todayPnL + profitLoss,
        };
      }
    }),

  updatePosition: (symbol, updates) =>
    set((state) => ({
      positions: state.positions.map((p) =>
        p.symbol === symbol ? { ...p, ...updates } : p
      ),
    })),

  updateBalance: (amount) =>
    set((state) => ({
      balance: state.balance + amount,
    })),
}));
