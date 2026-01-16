/**
 * Technical Indicators for Day Trading
 *
 * Based on methodologies from:
 * - "Technical Analysis of the Financial Markets" by John Murphy
 * - "How to Day Trade for a Living" by Andrew Aziz
 * - "Trading in the Zone" by Mark Douglas
 *
 * Key indicators for day trading:
 * 1. VWAP - Volume Weighted Average Price (institutional level)
 * 2. Moving Averages (EMA 9, 21, 50, 200)
 * 3. RSI - Relative Strength Index
 * 4. MACD - Moving Average Convergence Divergence
 * 5. Bollinger Bands
 * 6. ATR - Average True Range (for stops)
 * 7. Stochastic Oscillator
 * 8. Volume Analysis
 */

import { OHLCV } from '../data/market-data';

export interface IndicatorResult {
  timestamp: number;
  value: number;
}

export interface MACDResult {
  timestamp: number;
  macd: number;
  signal: number;
  histogram: number;
}

export interface BollingerBandsResult {
  timestamp: number;
  upper: number;
  middle: number;
  lower: number;
  bandwidth: number;
  percentB: number;
}

export interface StochasticResult {
  timestamp: number;
  k: number;
  d: number;
}

export interface VWAPResult {
  timestamp: number;
  vwap: number;
  upperBand1: number;
  upperBand2: number;
  lowerBand1: number;
  lowerBand2: number;
}

export interface PivotPointsResult {
  pivot: number;
  r1: number;
  r2: number;
  r3: number;
  s1: number;
  s2: number;
  s3: number;
}

/**
 * Simple Moving Average
 */
export function SMA(data: number[], period: number): number[] {
  const result: number[] = [];

  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      const slice = data.slice(i - period + 1, i + 1);
      const sum = slice.reduce((a, b) => a + b, 0);
      result.push(sum / period);
    }
  }

  return result;
}

/**
 * Exponential Moving Average
 * More responsive to recent price changes - crucial for day trading
 */
export function EMA(data: number[], period: number): number[] {
  const result: number[] = [];
  const multiplier = 2 / (period + 1);

  for (let i = 0; i < data.length; i++) {
    if (i === 0) {
      result.push(data[0]);
    } else if (i < period - 1) {
      // Use SMA for initial values
      const slice = data.slice(0, i + 1);
      result.push(slice.reduce((a, b) => a + b, 0) / (i + 1));
    } else if (i === period - 1) {
      // First EMA is SMA
      const slice = data.slice(0, period);
      result.push(slice.reduce((a, b) => a + b, 0) / period);
    } else {
      // EMA = (Close - EMA(prev)) * multiplier + EMA(prev)
      result.push((data[i] - result[i - 1]) * multiplier + result[i - 1]);
    }
  }

  return result;
}

/**
 * Relative Strength Index (RSI)
 * Measures momentum - oversold (<30) and overbought (>70)
 */
export function RSI(closes: number[], period: number = 14): IndicatorResult[] {
  const result: IndicatorResult[] = [];
  const gains: number[] = [];
  const losses: number[] = [];

  for (let i = 1; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? Math.abs(change) : 0);
  }

  for (let i = 0; i < closes.length; i++) {
    if (i < period) {
      result.push({ timestamp: i, value: NaN });
      continue;
    }

    let avgGain: number;
    let avgLoss: number;

    if (i === period) {
      // First RSI - use simple average
      avgGain = gains.slice(0, period).reduce((a, b) => a + b, 0) / period;
      avgLoss = losses.slice(0, period).reduce((a, b) => a + b, 0) / period;
    } else {
      // Smoothed average (Wilder's method)
      const prevResult = result[i - 1];
      const prevAvgGain = prevResult.value > 0
        ? (100 / (100 - prevResult.value) - 1) * avgLoss || 1
        : 1;
      const prevAvgLoss = prevResult.value > 0
        ? prevAvgGain / (100 / (100 - prevResult.value) - 1) || 1
        : 1;

      avgGain = (prevAvgGain * (period - 1) + gains[i - 1]) / period;
      avgLoss = (prevAvgLoss * (period - 1) + losses[i - 1]) / period;
    }

    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    const rsi = 100 - (100 / (1 + rs));

    result.push({ timestamp: i, value: rsi });
  }

  return result;
}

/**
 * MACD - Moving Average Convergence Divergence
 * Shows trend direction and momentum
 */
export function MACD(
  closes: number[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): MACDResult[] {
  const fastEMA = EMA(closes, fastPeriod);
  const slowEMA = EMA(closes, slowPeriod);

  const macdLine: number[] = [];
  for (let i = 0; i < closes.length; i++) {
    macdLine.push(fastEMA[i] - slowEMA[i]);
  }

  const signalLine = EMA(macdLine, signalPeriod);

  const result: MACDResult[] = [];
  for (let i = 0; i < closes.length; i++) {
    result.push({
      timestamp: i,
      macd: macdLine[i],
      signal: signalLine[i],
      histogram: macdLine[i] - signalLine[i],
    });
  }

  return result;
}

/**
 * Bollinger Bands
 * Shows volatility and potential reversal points
 */
export function BollingerBands(
  closes: number[],
  period: number = 20,
  stdDev: number = 2
): BollingerBandsResult[] {
  const sma = SMA(closes, period);
  const result: BollingerBandsResult[] = [];

  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) {
      result.push({
        timestamp: i,
        upper: NaN,
        middle: NaN,
        lower: NaN,
        bandwidth: NaN,
        percentB: NaN,
      });
      continue;
    }

    const slice = closes.slice(i - period + 1, i + 1);
    const mean = sma[i];

    // Calculate standard deviation
    const squaredDiffs = slice.map(v => Math.pow(v - mean, 2));
    const variance = squaredDiffs.reduce((a, b) => a + b, 0) / period;
    const std = Math.sqrt(variance);

    const upper = mean + stdDev * std;
    const lower = mean - stdDev * std;

    result.push({
      timestamp: i,
      upper,
      middle: mean,
      lower,
      bandwidth: (upper - lower) / mean,
      percentB: (closes[i] - lower) / (upper - lower),
    });
  }

  return result;
}

/**
 * Average True Range (ATR)
 * Measures volatility - crucial for setting stops
 */
export function ATR(candles: OHLCV[], period: number = 14): IndicatorResult[] {
  const trueRanges: number[] = [];
  const result: IndicatorResult[] = [];

  for (let i = 0; i < candles.length; i++) {
    if (i === 0) {
      trueRanges.push(candles[i].high - candles[i].low);
    } else {
      const tr = Math.max(
        candles[i].high - candles[i].low,
        Math.abs(candles[i].high - candles[i - 1].close),
        Math.abs(candles[i].low - candles[i - 1].close)
      );
      trueRanges.push(tr);
    }

    if (i < period - 1) {
      result.push({ timestamp: candles[i].timestamp, value: NaN });
    } else if (i === period - 1) {
      const atr = trueRanges.slice(0, period).reduce((a, b) => a + b, 0) / period;
      result.push({ timestamp: candles[i].timestamp, value: atr });
    } else {
      // Smoothed ATR (Wilder's method)
      const prevATR = result[i - 1].value;
      const atr = (prevATR * (period - 1) + trueRanges[i]) / period;
      result.push({ timestamp: candles[i].timestamp, value: atr });
    }
  }

  return result;
}

/**
 * Volume Weighted Average Price (VWAP)
 * THE most important indicator for day trading
 * Institutions use VWAP - price above VWAP = bullish, below = bearish
 */
export function VWAP(candles: OHLCV[], withBands: boolean = true): VWAPResult[] {
  const result: VWAPResult[] = [];
  let cumulativeTPV = 0;
  let cumulativeVolume = 0;
  const typicalPrices: number[] = [];

  for (let i = 0; i < candles.length; i++) {
    const typicalPrice = (candles[i].high + candles[i].low + candles[i].close) / 3;
    typicalPrices.push(typicalPrice);

    cumulativeTPV += typicalPrice * candles[i].volume;
    cumulativeVolume += candles[i].volume;

    const vwap = cumulativeVolume > 0 ? cumulativeTPV / cumulativeVolume : typicalPrice;

    // Calculate VWAP standard deviation bands
    let upperBand1 = vwap;
    let upperBand2 = vwap;
    let lowerBand1 = vwap;
    let lowerBand2 = vwap;

    if (withBands && i > 0) {
      const squaredDiffs = typicalPrices.map(tp => Math.pow(tp - vwap, 2));
      const variance = squaredDiffs.reduce((a, b) => a + b, 0) / typicalPrices.length;
      const std = Math.sqrt(variance);

      upperBand1 = vwap + std;
      upperBand2 = vwap + 2 * std;
      lowerBand1 = vwap - std;
      lowerBand2 = vwap - 2 * std;
    }

    result.push({
      timestamp: candles[i].timestamp,
      vwap,
      upperBand1,
      upperBand2,
      lowerBand1,
      lowerBand2,
    });
  }

  return result;
}

/**
 * Stochastic Oscillator
 * Shows momentum and potential reversals
 */
export function Stochastic(
  candles: OHLCV[],
  kPeriod: number = 14,
  dPeriod: number = 3
): StochasticResult[] {
  const result: StochasticResult[] = [];
  const kValues: number[] = [];

  for (let i = 0; i < candles.length; i++) {
    if (i < kPeriod - 1) {
      kValues.push(NaN);
      result.push({ timestamp: candles[i].timestamp, k: NaN, d: NaN });
      continue;
    }

    const slice = candles.slice(i - kPeriod + 1, i + 1);
    const highestHigh = Math.max(...slice.map(c => c.high));
    const lowestLow = Math.min(...slice.map(c => c.low));
    const currentClose = candles[i].close;

    const k = highestHigh === lowestLow
      ? 50
      : ((currentClose - lowestLow) / (highestHigh - lowestLow)) * 100;

    kValues.push(k);

    // Calculate %D (SMA of %K)
    let d = NaN;
    if (i >= kPeriod - 1 + dPeriod - 1) {
      const kSlice = kValues.slice(-dPeriod);
      d = kSlice.reduce((a, b) => a + b, 0) / dPeriod;
    }

    result.push({ timestamp: candles[i].timestamp, k, d });
  }

  return result;
}

/**
 * Pivot Points (Floor Trader Method)
 * Key support/resistance levels for day trading
 */
export function PivotPoints(
  previousHigh: number,
  previousLow: number,
  previousClose: number
): PivotPointsResult {
  const pivot = (previousHigh + previousLow + previousClose) / 3;

  return {
    pivot,
    r1: 2 * pivot - previousLow,
    r2: pivot + (previousHigh - previousLow),
    r3: previousHigh + 2 * (pivot - previousLow),
    s1: 2 * pivot - previousHigh,
    s2: pivot - (previousHigh - previousLow),
    s3: previousLow - 2 * (previousHigh - pivot),
  };
}

/**
 * Volume Analysis
 * Volume confirms price movements
 */
export function VolumeAnalysis(candles: OHLCV[], period: number = 20): {
  avgVolume: number;
  relativeVolume: number;
  volumeTrend: 'increasing' | 'decreasing' | 'stable';
  isHighVolume: boolean;
}[] {
  const result: {
    avgVolume: number;
    relativeVolume: number;
    volumeTrend: 'increasing' | 'decreasing' | 'stable';
    isHighVolume: boolean;
  }[] = [];

  for (let i = 0; i < candles.length; i++) {
    if (i < period - 1) {
      result.push({
        avgVolume: 0,
        relativeVolume: 1,
        volumeTrend: 'stable',
        isHighVolume: false,
      });
      continue;
    }

    const volumeSlice = candles.slice(i - period + 1, i + 1).map(c => c.volume);
    const avgVolume = volumeSlice.reduce((a, b) => a + b, 0) / period;
    const relativeVolume = candles[i].volume / avgVolume;

    // Determine volume trend
    const recentVolumes = volumeSlice.slice(-5);
    const olderVolumes = volumeSlice.slice(0, 5);
    const recentAvg = recentVolumes.reduce((a, b) => a + b, 0) / 5;
    const olderAvg = olderVolumes.reduce((a, b) => a + b, 0) / 5;

    let volumeTrend: 'increasing' | 'decreasing' | 'stable' = 'stable';
    if (recentAvg > olderAvg * 1.2) volumeTrend = 'increasing';
    else if (recentAvg < olderAvg * 0.8) volumeTrend = 'decreasing';

    result.push({
      avgVolume,
      relativeVolume,
      volumeTrend,
      isHighVolume: relativeVolume > 1.5,
    });
  }

  return result;
}

/**
 * Calculate all indicators at once for efficiency
 */
export function calculateAllIndicators(
  candles: OHLCV[],
  config: {
    emaPeriods: number[];
    rsiPeriod: number;
    macdFast: number;
    macdSlow: number;
    macdSignal: number;
    bbPeriod: number;
    bbStdDev: number;
    atrPeriod: number;
    stochK: number;
    stochD: number;
    volumePeriod: number;
  }
): {
  emas: Map<number, number[]>;
  rsi: IndicatorResult[];
  macd: MACDResult[];
  bollingerBands: BollingerBandsResult[];
  atr: IndicatorResult[];
  vwap: VWAPResult[];
  stochastic: StochasticResult[];
  volume: ReturnType<typeof VolumeAnalysis>;
} {
  const closes = candles.map(c => c.close);

  // Calculate EMAs
  const emas = new Map<number, number[]>();
  for (const period of config.emaPeriods) {
    emas.set(period, EMA(closes, period));
  }

  return {
    emas,
    rsi: RSI(closes, config.rsiPeriod),
    macd: MACD(closes, config.macdFast, config.macdSlow, config.macdSignal),
    bollingerBands: BollingerBands(closes, config.bbPeriod, config.bbStdDev),
    atr: ATR(candles, config.atrPeriod),
    vwap: VWAP(candles, true),
    stochastic: Stochastic(candles, config.stochK, config.stochD),
    volume: VolumeAnalysis(candles, config.volumePeriod),
  };
}

/**
 * Detect candlestick patterns
 */
export function detectCandlePattern(candles: OHLCV[]): string | null {
  if (candles.length < 3) return null;

  const current = candles[candles.length - 1];
  const prev = candles[candles.length - 2];
  const prevPrev = candles[candles.length - 3];

  const bodySize = Math.abs(current.close - current.open);
  const upperWick = current.high - Math.max(current.close, current.open);
  const lowerWick = Math.min(current.close, current.open) - current.low;
  const totalRange = current.high - current.low;

  // Doji - indecision
  if (bodySize < totalRange * 0.1) {
    return 'doji';
  }

  // Hammer / Hanging Man - potential reversal
  if (lowerWick > bodySize * 2 && upperWick < bodySize * 0.5) {
    return current.close > prev.close ? 'hammer' : 'hanging_man';
  }

  // Inverted Hammer / Shooting Star
  if (upperWick > bodySize * 2 && lowerWick < bodySize * 0.5) {
    return current.close > prev.close ? 'inverted_hammer' : 'shooting_star';
  }

  // Engulfing patterns
  const prevBody = Math.abs(prev.close - prev.open);
  if (bodySize > prevBody * 1.5) {
    if (prev.close < prev.open && current.close > current.open) {
      return 'bullish_engulfing';
    }
    if (prev.close > prev.open && current.close < current.open) {
      return 'bearish_engulfing';
    }
  }

  // Morning Star (bullish reversal)
  if (
    prevPrev.close < prevPrev.open && // First candle bearish
    Math.abs(prev.close - prev.open) < bodySize * 0.3 && // Small body
    current.close > current.open && // Current bullish
    current.close > (prevPrev.open + prevPrev.close) / 2 // Closes above midpoint
  ) {
    return 'morning_star';
  }

  // Evening Star (bearish reversal)
  if (
    prevPrev.close > prevPrev.open && // First candle bullish
    Math.abs(prev.close - prev.open) < bodySize * 0.3 && // Small body
    current.close < current.open && // Current bearish
    current.close < (prevPrev.open + prevPrev.close) / 2 // Closes below midpoint
  ) {
    return 'evening_star';
  }

  return null;
}
