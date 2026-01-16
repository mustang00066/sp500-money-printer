/**
 * Technical Indicators - Calculated locally in the app
 * All calculations are done in JavaScript without external dependencies
 */

import { Candle } from './marketData';

export interface IndicatorResult {
  rsi: number;
  macd: { macd: number; signal: number; histogram: number };
  ema9: number;
  ema21: number;
  ema50: number;
  ema200: number;
  vwap: number;
  bollingerBands: { upper: number; middle: number; lower: number; percentB: number };
  atr: number;
  stochastic: { k: number; d: number };
}

/**
 * Calculate Simple Moving Average
 */
export function sma(data: number[], period: number): number {
  if (data.length < period) return 0;
  const slice = data.slice(-period);
  return slice.reduce((sum, val) => sum + val, 0) / period;
}

/**
 * Calculate Exponential Moving Average
 */
export function ema(data: number[], period: number): number {
  if (data.length < period) return 0;

  const multiplier = 2 / (period + 1);
  let emaValue = sma(data.slice(0, period), period);

  for (let i = period; i < data.length; i++) {
    emaValue = (data[i] - emaValue) * multiplier + emaValue;
  }

  return emaValue;
}

/**
 * Calculate EMA series (returns array)
 */
function emaSeries(data: number[], period: number): number[] {
  if (data.length < period) return [];

  const result: number[] = [];
  const multiplier = 2 / (period + 1);
  let emaValue = sma(data.slice(0, period), period);
  result.push(emaValue);

  for (let i = period; i < data.length; i++) {
    emaValue = (data[i] - emaValue) * multiplier + emaValue;
    result.push(emaValue);
  }

  return result;
}

/**
 * Calculate RSI (Relative Strength Index)
 */
export function rsi(candles: Candle[], period: number = 14): number {
  if (candles.length < period + 1) return 50;

  const changes = [];
  for (let i = 1; i < candles.length; i++) {
    changes.push(candles[i].close - candles[i - 1].close);
  }

  let avgGain = 0;
  let avgLoss = 0;

  // Initial averages
  for (let i = 0; i < period; i++) {
    if (changes[i] > 0) avgGain += changes[i];
    else avgLoss += Math.abs(changes[i]);
  }
  avgGain /= period;
  avgLoss /= period;

  // Smoothed averages
  for (let i = period; i < changes.length; i++) {
    const change = changes[i];
    if (change > 0) {
      avgGain = (avgGain * (period - 1) + change) / period;
      avgLoss = (avgLoss * (period - 1)) / period;
    } else {
      avgGain = (avgGain * (period - 1)) / period;
      avgLoss = (avgLoss * (period - 1) + Math.abs(change)) / period;
    }
  }

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

/**
 * Calculate MACD
 */
export function macd(candles: Candle[]): { macd: number; signal: number; histogram: number } {
  const closes = candles.map(c => c.close);

  if (closes.length < 26) {
    return { macd: 0, signal: 0, histogram: 0 };
  }

  const ema12 = ema(closes, 12);
  const ema26 = ema(closes, 26);
  const macdLine = ema12 - ema26;

  // Calculate signal line (9-period EMA of MACD)
  const macdSeries: number[] = [];
  for (let i = 26; i <= closes.length; i++) {
    const slice = closes.slice(0, i);
    const e12 = ema(slice, 12);
    const e26 = ema(slice, 26);
    macdSeries.push(e12 - e26);
  }

  const signalLine = macdSeries.length >= 9 ? ema(macdSeries, 9) : 0;
  const histogram = macdLine - signalLine;

  return { macd: macdLine, signal: signalLine, histogram };
}

/**
 * Calculate Bollinger Bands
 */
export function bollingerBands(
  candles: Candle[],
  period: number = 20,
  stdDev: number = 2
): { upper: number; middle: number; lower: number; percentB: number } {
  const closes = candles.map(c => c.close);

  if (closes.length < period) {
    const price = closes[closes.length - 1] || 0;
    return { upper: price, middle: price, lower: price, percentB: 0.5 };
  }

  const slice = closes.slice(-period);
  const middle = sma(slice, period);

  // Calculate standard deviation
  const squaredDiffs = slice.map(val => Math.pow(val - middle, 2));
  const variance = squaredDiffs.reduce((sum, val) => sum + val, 0) / period;
  const std = Math.sqrt(variance);

  const upper = middle + stdDev * std;
  const lower = middle - stdDev * std;
  const currentPrice = closes[closes.length - 1];
  const percentB = (currentPrice - lower) / (upper - lower);

  return { upper, middle, lower, percentB };
}

/**
 * Calculate VWAP (Volume Weighted Average Price)
 */
export function vwap(candles: Candle[]): number {
  if (candles.length === 0) return 0;

  // Get today's candles only
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStart = today.getTime();

  const todayCandles = candles.filter(c => c.timestamp >= todayStart);
  if (todayCandles.length === 0) {
    // Use all candles if no today's data
    return calculateVwap(candles);
  }

  return calculateVwap(todayCandles);
}

function calculateVwap(candles: Candle[]): number {
  let cumulativeTPV = 0;
  let cumulativeVolume = 0;

  for (const candle of candles) {
    const typicalPrice = (candle.high + candle.low + candle.close) / 3;
    cumulativeTPV += typicalPrice * candle.volume;
    cumulativeVolume += candle.volume;
  }

  return cumulativeVolume > 0 ? cumulativeTPV / cumulativeVolume : 0;
}

/**
 * Calculate ATR (Average True Range)
 */
export function atr(candles: Candle[], period: number = 14): number {
  if (candles.length < period + 1) return 0;

  const trueRanges: number[] = [];

  for (let i = 1; i < candles.length; i++) {
    const high = candles[i].high;
    const low = candles[i].low;
    const prevClose = candles[i - 1].close;

    const tr = Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose)
    );
    trueRanges.push(tr);
  }

  // Calculate ATR using smoothed average
  let atrValue = sma(trueRanges.slice(0, period), period);

  for (let i = period; i < trueRanges.length; i++) {
    atrValue = (atrValue * (period - 1) + trueRanges[i]) / period;
  }

  return atrValue;
}

/**
 * Calculate Stochastic Oscillator
 */
export function stochastic(
  candles: Candle[],
  kPeriod: number = 14,
  dPeriod: number = 3
): { k: number; d: number } {
  if (candles.length < kPeriod) {
    return { k: 50, d: 50 };
  }

  const kValues: number[] = [];

  for (let i = kPeriod - 1; i < candles.length; i++) {
    const slice = candles.slice(i - kPeriod + 1, i + 1);
    const high = Math.max(...slice.map(c => c.high));
    const low = Math.min(...slice.map(c => c.low));
    const close = slice[slice.length - 1].close;

    const k = high !== low ? ((close - low) / (high - low)) * 100 : 50;
    kValues.push(k);
  }

  const k = kValues[kValues.length - 1];
  const d = kValues.length >= dPeriod ? sma(kValues.slice(-dPeriod), dPeriod) : k;

  return { k, d };
}

/**
 * Calculate all indicators for a symbol
 */
export function calculateAllIndicators(candles: Candle[]): IndicatorResult {
  const closes = candles.map(c => c.close);

  return {
    rsi: rsi(candles, 14),
    macd: macd(candles),
    ema9: ema(closes, 9),
    ema21: ema(closes, 21),
    ema50: ema(closes, 50),
    ema200: ema(closes, 200),
    vwap: vwap(candles),
    bollingerBands: bollingerBands(candles, 20, 2),
    atr: atr(candles, 14),
    stochastic: stochastic(candles, 14, 3),
  };
}
