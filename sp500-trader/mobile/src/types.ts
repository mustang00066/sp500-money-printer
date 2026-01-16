/**
 * Type definitions for the SP500 Trader mobile app
 */

export type SignalType = 'BUY' | 'SELL' | 'HOLD';
export type SignalStrength = 'STRONG' | 'MODERATE' | 'WEAK';

export interface TradingSignal {
  symbol: string;
  type: SignalType;
  strength: SignalStrength;
  strategy: string;
  entry: number;
  stopLoss: number;
  target1: number;
  target2: number;
  target3: number;
  riskRewardRatio: number;
  confidence: number;
  reasons: string[];
  timestamp: string;
  indicators: {
    rsi: number;
    macdHistogram: number;
    vwapPosition: 'above' | 'below' | 'at';
    trend: 'bullish' | 'bearish' | 'neutral';
    volume: 'high' | 'normal' | 'low';
  };
}

export interface EngineStats {
  totalSignals: number;
  buySignals: number;
  sellSignals: number;
  strongSignals: number;
  lastSignalTime: string | null;
  symbolsMonitored: number;
  isRunning: boolean;
  marketOpen: boolean;
  uptimeSeconds: number;
}

export interface Stock {
  symbol: string;
  name: string;
  sector: string;
  industry: string;
  marketCap?: number;
  avgVolume?: number;
  beta?: number;
}

export interface OHLCV {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  vwap?: number;
}

export interface NotificationSettings {
  enablePush: boolean;
  enableSound: boolean;
  enableVibration: boolean;
  minSignalStrength: SignalStrength;
  minConfidence: number;
  watchlistOnly: boolean;
}

export interface Position {
  symbol: string;
  type: 'LONG' | 'SHORT';
  entry: number;
  quantity: number;
  stopLoss: number;
  target: number;
  openedAt: string;
  pnl: number;
  pnlPercent: number;
}
