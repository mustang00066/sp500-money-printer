/**
 * Trading Configuration
 * Based on principles from:
 * - "How to Day Trade for a Living" by Andrew Aziz
 * - "Trading in the Zone" by Mark Douglas
 * - "Technical Analysis of the Financial Markets" by John Murphy
 * - "Japanese Candlestick Charting Techniques" by Steve Nison
 * - "Market Wizards" by Jack Schwager
 */

export interface TradingConfig {
  // Capital Management
  initialCapital: number;
  maxPositionSize: number; // Max % of capital per trade
  riskPerTrade: number; // Max % risk per trade
  targetDailyReturn: number; // Target daily return (5%)
  maxDailyLoss: number; // Stop trading if hit

  // Position Sizing
  maxOpenPositions: number;
  positionSizeMethod: 'fixed' | 'volatility' | 'atr';

  // Risk Management
  stopLossPercent: number;
  takeProfitPercent: number;
  trailingStopPercent: number;
  breakEvenAfterPercent: number;

  // Time Windows
  marketOpenTime: string; // ET
  marketCloseTime: string; // ET
  avoidFirstMinutes: number; // Avoid opening volatility
  avoidLastMinutes: number; // Avoid closing volatility
  primeTimeStart: string; // Best trading hours
  primeTimeEnd: string;

  // Technical Indicators Settings
  indicators: IndicatorSettings;

  // Strategy Weights
  strategyWeights: StrategyWeights;
}

export interface IndicatorSettings {
  // Moving Averages
  ema: {
    fast: number;
    medium: number;
    slow: number;
    trend: number;
  };

  // RSI
  rsi: {
    period: number;
    oversold: number;
    overbought: number;
  };

  // MACD
  macd: {
    fastPeriod: number;
    slowPeriod: number;
    signalPeriod: number;
  };

  // Bollinger Bands
  bollingerBands: {
    period: number;
    stdDev: number;
  };

  // VWAP
  vwap: {
    enabled: boolean;
  };

  // ATR (for volatility)
  atr: {
    period: number;
    multiplier: number;
  };

  // Volume
  volume: {
    averagePeriod: number;
    significantMultiplier: number;
  };

  // Stochastic
  stochastic: {
    kPeriod: number;
    dPeriod: number;
    oversold: number;
    overbought: number;
  };
}

export interface StrategyWeights {
  vwapBounce: number;
  openingRangeBreakout: number;
  momentumIgnition: number;
  meanReversion: number;
  breakoutPullback: number;
  gapAndGo: number;
  abcdPattern: number;
  trendFollowing: number;
  volumeSpike: number;
  multiTimeframe: number;
}

export const defaultConfig: TradingConfig = {
  // Capital Management - Conservative for 5% daily target
  initialCapital: 10000,
  maxPositionSize: 0.25, // 25% max per position
  riskPerTrade: 0.01, // 1% risk per trade (conservative)
  targetDailyReturn: 0.05, // 5% target
  maxDailyLoss: 0.03, // Stop at 3% daily loss

  // Position Sizing
  maxOpenPositions: 4,
  positionSizeMethod: 'volatility',

  // Risk Management (Tight for day trading)
  stopLossPercent: 0.005, // 0.5% stop loss
  takeProfitPercent: 0.015, // 1.5% take profit (3:1 reward ratio)
  trailingStopPercent: 0.003, // 0.3% trailing stop
  breakEvenAfterPercent: 0.005, // Move stop to breakeven after 0.5% gain

  // Time Windows (Eastern Time)
  marketOpenTime: '09:30',
  marketCloseTime: '16:00',
  avoidFirstMinutes: 15, // Let opening chaos settle
  avoidLastMinutes: 15, // Avoid closing volatility
  primeTimeStart: '09:45', // Prime trading window
  primeTimeEnd: '11:30', // Most volume/volatility

  // Technical Indicators
  indicators: {
    ema: {
      fast: 9,
      medium: 21,
      slow: 50,
      trend: 200,
    },
    rsi: {
      period: 14,
      oversold: 30,
      overbought: 70,
    },
    macd: {
      fastPeriod: 12,
      slowPeriod: 26,
      signalPeriod: 9,
    },
    bollingerBands: {
      period: 20,
      stdDev: 2,
    },
    vwap: {
      enabled: true,
    },
    atr: {
      period: 14,
      multiplier: 2,
    },
    volume: {
      averagePeriod: 20,
      significantMultiplier: 1.5,
    },
    stochastic: {
      kPeriod: 14,
      dPeriod: 3,
      oversold: 20,
      overbought: 80,
    },
  },

  // Strategy Weights (how much each strategy contributes to signals)
  // These should sum to 1.0
  strategyWeights: {
    vwapBounce: 0.15, // VWAP is key for institutions
    openingRangeBreakout: 0.15, // ORB is powerful for day trading
    momentumIgnition: 0.12, // Quick momentum plays
    meanReversion: 0.10, // Fade extended moves
    breakoutPullback: 0.12, // Enter on pullbacks to breakout
    gapAndGo: 0.10, // Morning gap plays
    abcdPattern: 0.08, // Classic pattern
    trendFollowing: 0.10, // Follow the trend
    volumeSpike: 0.05, // Volume precedes price
    multiTimeframe: 0.03, // Confluence confirmation
  },
};

// Risk-adjusted position sizing based on ATR
export function calculatePositionSize(
  capital: number,
  price: number,
  atr: number,
  config: TradingConfig
): number {
  const riskAmount = capital * config.riskPerTrade;
  const stopDistance = atr * config.indicators.atr.multiplier;
  const sharesFromRisk = Math.floor(riskAmount / stopDistance);
  const maxSharesFromCapital = Math.floor(
    (capital * config.maxPositionSize) / price
  );
  return Math.min(sharesFromRisk, maxSharesFromCapital);
}

// Calculate required win rate for profitability
export function calculateRequiredWinRate(
  riskRewardRatio: number
): number {
  // Win Rate = 1 / (1 + R:R)
  return 1 / (1 + riskRewardRatio);
}

// Andrew Aziz's 2:1 or 3:1 risk-reward rule
export function validateRiskReward(
  entry: number,
  stopLoss: number,
  target: number
): { valid: boolean; ratio: number } {
  const risk = Math.abs(entry - stopLoss);
  const reward = Math.abs(target - entry);
  const ratio = reward / risk;
  return {
    valid: ratio >= 2, // Minimum 2:1 ratio
    ratio,
  };
}
