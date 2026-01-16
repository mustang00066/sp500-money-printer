/**
 * Day Trading Strategies
 *
 * Implementing proven strategies from:
 * - Andrew Aziz's "How to Day Trade for a Living"
 * - Linda Raschke's "Street Smarts"
 * - Al Brooks' "Reading Price Charts Bar by Bar"
 * - Oliver Velez's "Tools and Tactics for the Master Day Trader"
 *
 * Key Principles:
 * 1. Never trade against the trend
 * 2. VWAP is king for intraday
 * 3. Volume confirms moves
 * 4. Risk management > entries
 * 5. Wait for high-probability setups
 */

import { OHLCV } from '../data/market-data';
import {
  EMA,
  RSI,
  MACD,
  BollingerBands,
  ATR,
  VWAP,
  Stochastic,
  VolumeAnalysis,
  PivotPoints,
  detectCandlePattern,
  calculateAllIndicators,
} from '../indicators/technical-indicators';
import { defaultConfig, TradingConfig } from '../config/trading-config';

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
  confidence: number; // 0-100
  reasons: string[];
  timestamp: Date;
  indicators: {
    rsi: number;
    macdHistogram: number;
    vwapPosition: 'above' | 'below' | 'at';
    trend: 'bullish' | 'bearish' | 'neutral';
    volume: 'high' | 'normal' | 'low';
  };
}

export interface StrategyContext {
  candles: OHLCV[];
  symbol: string;
  currentPrice: number;
  indicators: ReturnType<typeof calculateAllIndicators>;
  pivotPoints: ReturnType<typeof PivotPoints>;
  preMarketHigh?: number;
  preMarketLow?: number;
  previousDayHigh: number;
  previousDayLow: number;
  previousDayClose: number;
  openingPrice: number;
  config: TradingConfig;
}

/**
 * Strategy 1: VWAP Bounce Strategy (Andrew Aziz)
 *
 * VWAP is where institutions execute trades
 * - Buy when price bounces off VWAP from above in uptrend
 * - Sell when price bounces off VWAP from below in downtrend
 */
export function vwapBounceStrategy(ctx: StrategyContext): TradingSignal | null {
  const { candles, symbol, currentPrice, indicators, config } = ctx;
  const vwap = indicators.vwap;
  const ema9 = indicators.emas.get(9)!;

  if (vwap.length < 20 || !vwap[vwap.length - 1]) return null;

  const currentVWAP = vwap[vwap.length - 1].vwap;
  const prevVWAP = vwap[vwap.length - 2].vwap;
  const current = candles[candles.length - 1];
  const prev = candles[candles.length - 2];
  const prevPrev = candles[candles.length - 3];

  // Determine trend using EMA
  const trend = ema9[ema9.length - 1] > ema9[ema9.length - 5] ? 'bullish' : 'bearish';

  const atr = indicators.atr[indicators.atr.length - 1]?.value || currentPrice * 0.01;
  const reasons: string[] = [];

  // BULLISH VWAP BOUNCE
  // Price was above VWAP, pulled back to touch/slightly below, now bouncing up
  if (
    trend === 'bullish' &&
    prev.low <= currentVWAP * 1.002 && // Previous candle touched VWAP
    prev.low >= currentVWAP * 0.995 && // But didn't go too far below
    current.close > current.open && // Current candle is green
    current.close > prev.close && // Price moving up
    currentPrice > currentVWAP // Currently above VWAP
  ) {
    reasons.push('Price bounced off VWAP support');
    reasons.push('Uptrend confirmed by EMA9');
    reasons.push('Bullish candle after VWAP touch');

    const entry = currentPrice;
    const stopLoss = Math.min(prev.low, currentVWAP) - atr * 0.5;
    const risk = entry - stopLoss;
    const target1 = entry + risk * 2;
    const target2 = entry + risk * 3;
    const target3 = entry + risk * 4;

    return {
      symbol,
      type: 'BUY',
      strength: 'STRONG',
      strategy: 'VWAP Bounce',
      entry,
      stopLoss,
      target1,
      target2,
      target3,
      riskRewardRatio: 2,
      confidence: 75,
      reasons,
      timestamp: new Date(),
      indicators: {
        rsi: indicators.rsi[indicators.rsi.length - 1]?.value || 50,
        macdHistogram: indicators.macd[indicators.macd.length - 1]?.histogram || 0,
        vwapPosition: 'above',
        trend: 'bullish',
        volume: indicators.volume[indicators.volume.length - 1]?.isHighVolume ? 'high' : 'normal',
      },
    };
  }

  // BEARISH VWAP REJECTION
  // Price was below VWAP, rallied to touch, rejected
  if (
    trend === 'bearish' &&
    prev.high >= currentVWAP * 0.998 && // Previous candle touched VWAP
    prev.high <= currentVWAP * 1.005 && // But didn't go too far above
    current.close < current.open && // Current candle is red
    current.close < prev.close && // Price moving down
    currentPrice < currentVWAP // Currently below VWAP
  ) {
    reasons.push('Price rejected at VWAP resistance');
    reasons.push('Downtrend confirmed by EMA9');
    reasons.push('Bearish candle after VWAP touch');

    const entry = currentPrice;
    const stopLoss = Math.max(prev.high, currentVWAP) + atr * 0.5;
    const risk = stopLoss - entry;
    const target1 = entry - risk * 2;
    const target2 = entry - risk * 3;
    const target3 = entry - risk * 4;

    return {
      symbol,
      type: 'SELL',
      strength: 'STRONG',
      strategy: 'VWAP Rejection',
      entry,
      stopLoss,
      target1,
      target2,
      target3,
      riskRewardRatio: 2,
      confidence: 75,
      reasons,
      timestamp: new Date(),
      indicators: {
        rsi: indicators.rsi[indicators.rsi.length - 1]?.value || 50,
        macdHistogram: indicators.macd[indicators.macd.length - 1]?.histogram || 0,
        vwapPosition: 'below',
        trend: 'bearish',
        volume: indicators.volume[indicators.volume.length - 1]?.isHighVolume ? 'high' : 'normal',
      },
    };
  }

  return null;
}

/**
 * Strategy 2: Opening Range Breakout (ORB)
 *
 * One of the most reliable day trading strategies
 * - Define the high/low of first 15-30 minutes
 * - Buy on breakout above with volume
 * - Sell on breakdown below with volume
 */
export function openingRangeBreakout(ctx: StrategyContext): TradingSignal | null {
  const { candles, symbol, currentPrice, indicators, config, openingPrice } = ctx;

  // Need at least 30 minutes of data
  if (candles.length < 30) return null;

  // Calculate opening range (first 15 candles if 1-min, first 3 if 5-min)
  const orbCandles = candles.slice(0, Math.min(15, candles.length));
  const orbHigh = Math.max(...orbCandles.map(c => c.high));
  const orbLow = Math.min(...orbCandles.map(c => c.low));
  const orbRange = orbHigh - orbLow;

  const current = candles[candles.length - 1];
  const atr = indicators.atr[indicators.atr.length - 1]?.value || currentPrice * 0.01;
  const volumeData = indicators.volume[indicators.volume.length - 1];
  const reasons: string[] = [];

  // BULLISH BREAKOUT
  if (
    currentPrice > orbHigh && // Breaking above ORB high
    current.close > current.open && // Bullish candle
    volumeData?.isHighVolume // High volume confirms breakout
  ) {
    reasons.push(`Breaking above Opening Range High: $${orbHigh.toFixed(2)}`);
    reasons.push('High volume confirming breakout');
    reasons.push('Bullish momentum');

    const entry = currentPrice;
    const stopLoss = orbHigh - orbRange * 0.5; // Stop just below ORB high
    const risk = entry - stopLoss;
    const target1 = entry + orbRange; // First target = ORB range extension
    const target2 = entry + orbRange * 1.5;
    const target3 = entry + orbRange * 2;

    return {
      symbol,
      type: 'BUY',
      strength: volumeData.relativeVolume > 2 ? 'STRONG' : 'MODERATE',
      strategy: 'Opening Range Breakout',
      entry,
      stopLoss,
      target1,
      target2,
      target3,
      riskRewardRatio: orbRange / risk,
      confidence: volumeData.relativeVolume > 2 ? 80 : 65,
      reasons,
      timestamp: new Date(),
      indicators: {
        rsi: indicators.rsi[indicators.rsi.length - 1]?.value || 50,
        macdHistogram: indicators.macd[indicators.macd.length - 1]?.histogram || 0,
        vwapPosition: currentPrice > indicators.vwap[indicators.vwap.length - 1]?.vwap ? 'above' : 'below',
        trend: 'bullish',
        volume: 'high',
      },
    };
  }

  // BEARISH BREAKDOWN
  if (
    currentPrice < orbLow && // Breaking below ORB low
    current.close < current.open && // Bearish candle
    volumeData?.isHighVolume // High volume confirms breakdown
  ) {
    reasons.push(`Breaking below Opening Range Low: $${orbLow.toFixed(2)}`);
    reasons.push('High volume confirming breakdown');
    reasons.push('Bearish momentum');

    const entry = currentPrice;
    const stopLoss = orbLow + orbRange * 0.5;
    const risk = stopLoss - entry;
    const target1 = entry - orbRange;
    const target2 = entry - orbRange * 1.5;
    const target3 = entry - orbRange * 2;

    return {
      symbol,
      type: 'SELL',
      strength: volumeData.relativeVolume > 2 ? 'STRONG' : 'MODERATE',
      strategy: 'Opening Range Breakdown',
      entry,
      stopLoss,
      target1,
      target2,
      target3,
      riskRewardRatio: orbRange / risk,
      confidence: volumeData.relativeVolume > 2 ? 80 : 65,
      reasons,
      timestamp: new Date(),
      indicators: {
        rsi: indicators.rsi[indicators.rsi.length - 1]?.value || 50,
        macdHistogram: indicators.macd[indicators.macd.length - 1]?.histogram || 0,
        vwapPosition: currentPrice > indicators.vwap[indicators.vwap.length - 1]?.vwap ? 'above' : 'below',
        trend: 'bearish',
        volume: 'high',
      },
    };
  }

  return null;
}

/**
 * Strategy 3: Momentum Ignition
 *
 * Catch strong directional moves early
 * - RSI breaking out of range
 * - MACD histogram turning positive/negative
 * - Volume surge
 */
export function momentumIgnition(ctx: StrategyContext): TradingSignal | null {
  const { candles, symbol, currentPrice, indicators, config } = ctx;

  if (candles.length < 20) return null;

  const rsi = indicators.rsi;
  const macd = indicators.macd;
  const volume = indicators.volume;
  const vwap = indicators.vwap;

  const currentRSI = rsi[rsi.length - 1]?.value;
  const prevRSI = rsi[rsi.length - 2]?.value;
  const currentMACD = macd[macd.length - 1];
  const prevMACD = macd[macd.length - 2];
  const currentVolume = volume[volume.length - 1];

  if (!currentRSI || !prevRSI || !currentMACD || !prevMACD) return null;

  const current = candles[candles.length - 1];
  const atr = indicators.atr[indicators.atr.length - 1]?.value || currentPrice * 0.01;
  const reasons: string[] = [];

  // BULLISH MOMENTUM IGNITION
  // RSI crossing above 50 from below + MACD histogram turning positive + volume surge
  if (
    prevRSI < 50 && currentRSI > 50 && // RSI crossing above 50
    currentMACD.histogram > 0 && prevMACD.histogram <= 0 && // MACD turning positive
    currentVolume?.isHighVolume && // Volume surge
    current.close > current.open // Bullish candle
  ) {
    reasons.push('RSI momentum crossing above 50');
    reasons.push('MACD histogram turning positive');
    reasons.push('Volume surge confirming momentum');

    const entry = currentPrice;
    const stopLoss = current.low - atr;
    const risk = entry - stopLoss;
    const target1 = entry + risk * 2;
    const target2 = entry + risk * 3;
    const target3 = entry + risk * 4;

    return {
      symbol,
      type: 'BUY',
      strength: 'STRONG',
      strategy: 'Momentum Ignition',
      entry,
      stopLoss,
      target1,
      target2,
      target3,
      riskRewardRatio: 2,
      confidence: 70,
      reasons,
      timestamp: new Date(),
      indicators: {
        rsi: currentRSI,
        macdHistogram: currentMACD.histogram,
        vwapPosition: currentPrice > vwap[vwap.length - 1]?.vwap ? 'above' : 'below',
        trend: 'bullish',
        volume: 'high',
      },
    };
  }

  // BEARISH MOMENTUM IGNITION
  if (
    prevRSI > 50 && currentRSI < 50 && // RSI crossing below 50
    currentMACD.histogram < 0 && prevMACD.histogram >= 0 && // MACD turning negative
    currentVolume?.isHighVolume && // Volume surge
    current.close < current.open // Bearish candle
  ) {
    reasons.push('RSI momentum crossing below 50');
    reasons.push('MACD histogram turning negative');
    reasons.push('Volume surge confirming momentum');

    const entry = currentPrice;
    const stopLoss = current.high + atr;
    const risk = stopLoss - entry;
    const target1 = entry - risk * 2;
    const target2 = entry - risk * 3;
    const target3 = entry - risk * 4;

    return {
      symbol,
      type: 'SELL',
      strength: 'STRONG',
      strategy: 'Momentum Ignition',
      entry,
      stopLoss,
      target1,
      target2,
      target3,
      riskRewardRatio: 2,
      confidence: 70,
      reasons,
      timestamp: new Date(),
      indicators: {
        rsi: currentRSI,
        macdHistogram: currentMACD.histogram,
        vwapPosition: currentPrice > vwap[vwap.length - 1]?.vwap ? 'above' : 'below',
        trend: 'bearish',
        volume: 'high',
      },
    };
  }

  return null;
}

/**
 * Strategy 4: Mean Reversion (Bollinger Band Squeeze)
 *
 * Fade extended moves
 * - Price at Bollinger Band extremes
 * - RSI overbought/oversold
 * - Volume decreasing (exhaustion)
 */
export function meanReversion(ctx: StrategyContext): TradingSignal | null {
  const { candles, symbol, currentPrice, indicators, config } = ctx;

  if (candles.length < 20) return null;

  const bb = indicators.bollingerBands;
  const rsi = indicators.rsi;
  const volume = indicators.volume;
  const vwap = indicators.vwap;

  const currentBB = bb[bb.length - 1];
  const currentRSI = rsi[rsi.length - 1]?.value;
  const currentVolume = volume[volume.length - 1];

  if (!currentBB || !currentRSI) return null;

  const current = candles[candles.length - 1];
  const atr = indicators.atr[indicators.atr.length - 1]?.value || currentPrice * 0.01;
  const reasons: string[] = [];

  // BULLISH MEAN REVERSION (oversold bounce)
  if (
    currentPrice <= currentBB.lower && // At or below lower Bollinger Band
    currentRSI < 30 && // RSI oversold
    currentVolume?.volumeTrend === 'decreasing' && // Selling exhaustion
    current.close > current.open // Bullish reversal candle
  ) {
    reasons.push('Price at lower Bollinger Band');
    reasons.push(`RSI oversold at ${currentRSI.toFixed(1)}`);
    reasons.push('Selling exhaustion detected');

    const entry = currentPrice;
    const stopLoss = currentBB.lower - atr;
    const target1 = currentBB.middle; // Target middle band
    const target2 = currentBB.upper; // Target upper band
    const target3 = currentBB.upper + (currentBB.upper - currentBB.middle);

    return {
      symbol,
      type: 'BUY',
      strength: currentRSI < 25 ? 'STRONG' : 'MODERATE',
      strategy: 'Mean Reversion',
      entry,
      stopLoss,
      target1,
      target2,
      target3,
      riskRewardRatio: (target1 - entry) / (entry - stopLoss),
      confidence: currentRSI < 25 ? 75 : 60,
      reasons,
      timestamp: new Date(),
      indicators: {
        rsi: currentRSI,
        macdHistogram: indicators.macd[indicators.macd.length - 1]?.histogram || 0,
        vwapPosition: currentPrice > vwap[vwap.length - 1]?.vwap ? 'above' : 'below',
        trend: 'neutral',
        volume: 'low',
      },
    };
  }

  // BEARISH MEAN REVERSION (overbought fade)
  if (
    currentPrice >= currentBB.upper && // At or above upper Bollinger Band
    currentRSI > 70 && // RSI overbought
    currentVolume?.volumeTrend === 'decreasing' && // Buying exhaustion
    current.close < current.open // Bearish reversal candle
  ) {
    reasons.push('Price at upper Bollinger Band');
    reasons.push(`RSI overbought at ${currentRSI.toFixed(1)}`);
    reasons.push('Buying exhaustion detected');

    const entry = currentPrice;
    const stopLoss = currentBB.upper + atr;
    const target1 = currentBB.middle;
    const target2 = currentBB.lower;
    const target3 = currentBB.lower - (currentBB.middle - currentBB.lower);

    return {
      symbol,
      type: 'SELL',
      strength: currentRSI > 75 ? 'STRONG' : 'MODERATE',
      strategy: 'Mean Reversion',
      entry,
      stopLoss,
      target1,
      target2,
      target3,
      riskRewardRatio: (entry - target1) / (stopLoss - entry),
      confidence: currentRSI > 75 ? 75 : 60,
      reasons,
      timestamp: new Date(),
      indicators: {
        rsi: currentRSI,
        macdHistogram: indicators.macd[indicators.macd.length - 1]?.histogram || 0,
        vwapPosition: currentPrice > vwap[vwap.length - 1]?.vwap ? 'above' : 'below',
        trend: 'neutral',
        volume: 'low',
      },
    };
  }

  return null;
}

/**
 * Strategy 5: Gap and Go
 *
 * Trade morning gaps
 * - Stock gaps up/down significantly in pre-market
 * - Wait for first pullback
 * - Enter in gap direction
 */
export function gapAndGo(ctx: StrategyContext): TradingSignal | null {
  const { candles, symbol, currentPrice, indicators, previousDayClose, openingPrice } = ctx;

  if (candles.length < 5) return null;

  const gapPercent = ((openingPrice - previousDayClose) / previousDayClose) * 100;

  // Only trade significant gaps (> 2%)
  if (Math.abs(gapPercent) < 2) return null;

  const current = candles[candles.length - 1];
  const atr = indicators.atr[indicators.atr.length - 1]?.value || currentPrice * 0.01;
  const vwap = indicators.vwap;
  const volume = indicators.volume[indicators.volume.length - 1];
  const reasons: string[] = [];

  // GAP UP - BUY
  if (
    gapPercent > 2 && // Significant gap up
    currentPrice > openingPrice && // Price holding above gap
    currentPrice > vwap[vwap.length - 1]?.vwap && // Above VWAP
    current.close > current.open && // Bullish candle
    volume?.isHighVolume // Volume confirms
  ) {
    reasons.push(`Gap up ${gapPercent.toFixed(1)}% from previous close`);
    reasons.push('Price holding above opening price');
    reasons.push('Strong volume supporting gap');

    const entry = currentPrice;
    const stopLoss = Math.min(openingPrice, vwap[vwap.length - 1]?.vwap) - atr * 0.5;
    const risk = entry - stopLoss;
    const gapSize = openingPrice - previousDayClose;
    const target1 = openingPrice + gapSize * 0.5;
    const target2 = openingPrice + gapSize;
    const target3 = openingPrice + gapSize * 1.5;

    return {
      symbol,
      type: 'BUY',
      strength: gapPercent > 5 ? 'STRONG' : 'MODERATE',
      strategy: 'Gap and Go',
      entry,
      stopLoss,
      target1,
      target2,
      target3,
      riskRewardRatio: (target1 - entry) / risk,
      confidence: gapPercent > 5 ? 70 : 60,
      reasons,
      timestamp: new Date(),
      indicators: {
        rsi: indicators.rsi[indicators.rsi.length - 1]?.value || 50,
        macdHistogram: indicators.macd[indicators.macd.length - 1]?.histogram || 0,
        vwapPosition: 'above',
        trend: 'bullish',
        volume: 'high',
      },
    };
  }

  // GAP DOWN - SELL
  if (
    gapPercent < -2 && // Significant gap down
    currentPrice < openingPrice && // Price below gap
    currentPrice < vwap[vwap.length - 1]?.vwap && // Below VWAP
    current.close < current.open && // Bearish candle
    volume?.isHighVolume
  ) {
    reasons.push(`Gap down ${Math.abs(gapPercent).toFixed(1)}% from previous close`);
    reasons.push('Price holding below opening price');
    reasons.push('Strong volume supporting gap');

    const entry = currentPrice;
    const stopLoss = Math.max(openingPrice, vwap[vwap.length - 1]?.vwap) + atr * 0.5;
    const risk = stopLoss - entry;
    const gapSize = previousDayClose - openingPrice;
    const target1 = openingPrice - gapSize * 0.5;
    const target2 = openingPrice - gapSize;
    const target3 = openingPrice - gapSize * 1.5;

    return {
      symbol,
      type: 'SELL',
      strength: gapPercent < -5 ? 'STRONG' : 'MODERATE',
      strategy: 'Gap and Go',
      entry,
      stopLoss,
      target1,
      target2,
      target3,
      riskRewardRatio: (entry - target1) / risk,
      confidence: gapPercent < -5 ? 70 : 60,
      reasons,
      timestamp: new Date(),
      indicators: {
        rsi: indicators.rsi[indicators.rsi.length - 1]?.value || 50,
        macdHistogram: indicators.macd[indicators.macd.length - 1]?.histogram || 0,
        vwapPosition: 'below',
        trend: 'bearish',
        volume: 'high',
      },
    };
  }

  return null;
}

/**
 * Strategy 6: EMA Crossover with Volume Confirmation
 *
 * Classic trend following with volume filter
 */
export function emaCrossoverStrategy(ctx: StrategyContext): TradingSignal | null {
  const { candles, symbol, currentPrice, indicators, config } = ctx;

  const ema9 = indicators.emas.get(9)!;
  const ema21 = indicators.emas.get(21)!;
  const ema50 = indicators.emas.get(50)!;

  if (!ema9 || !ema21 || !ema50 || ema50.length < 2) return null;

  const current = candles[candles.length - 1];
  const currentEma9 = ema9[ema9.length - 1];
  const prevEma9 = ema9[ema9.length - 2];
  const currentEma21 = ema21[ema21.length - 1];
  const prevEma21 = ema21[ema21.length - 2];
  const currentEma50 = ema50[ema50.length - 1];

  const volume = indicators.volume[indicators.volume.length - 1];
  const atr = indicators.atr[indicators.atr.length - 1]?.value || currentPrice * 0.01;
  const vwap = indicators.vwap;
  const reasons: string[] = [];

  // BULLISH EMA CROSSOVER
  // 9 EMA crosses above 21 EMA, both above 50 EMA
  if (
    prevEma9 <= prevEma21 && currentEma9 > currentEma21 && // 9 crossing above 21
    currentEma9 > currentEma50 && // Above 50 EMA (trend filter)
    volume?.relativeVolume > 1.2 && // Volume confirming
    current.close > current.open // Bullish candle
  ) {
    reasons.push('EMA 9 crossing above EMA 21');
    reasons.push('Price above EMA 50 (bullish trend)');
    reasons.push('Volume confirming crossover');

    const entry = currentPrice;
    const stopLoss = Math.min(currentEma21, current.low) - atr * 0.5;
    const risk = entry - stopLoss;
    const target1 = entry + risk * 2;
    const target2 = entry + risk * 3;
    const target3 = entry + risk * 4;

    return {
      symbol,
      type: 'BUY',
      strength: volume.relativeVolume > 1.5 ? 'STRONG' : 'MODERATE',
      strategy: 'EMA Crossover',
      entry,
      stopLoss,
      target1,
      target2,
      target3,
      riskRewardRatio: 2,
      confidence: volume.relativeVolume > 1.5 ? 70 : 55,
      reasons,
      timestamp: new Date(),
      indicators: {
        rsi: indicators.rsi[indicators.rsi.length - 1]?.value || 50,
        macdHistogram: indicators.macd[indicators.macd.length - 1]?.histogram || 0,
        vwapPosition: currentPrice > vwap[vwap.length - 1]?.vwap ? 'above' : 'below',
        trend: 'bullish',
        volume: volume.isHighVolume ? 'high' : 'normal',
      },
    };
  }

  // BEARISH EMA CROSSOVER
  if (
    prevEma9 >= prevEma21 && currentEma9 < currentEma21 && // 9 crossing below 21
    currentEma9 < currentEma50 && // Below 50 EMA
    volume?.relativeVolume > 1.2 &&
    current.close < current.open
  ) {
    reasons.push('EMA 9 crossing below EMA 21');
    reasons.push('Price below EMA 50 (bearish trend)');
    reasons.push('Volume confirming crossover');

    const entry = currentPrice;
    const stopLoss = Math.max(currentEma21, current.high) + atr * 0.5;
    const risk = stopLoss - entry;
    const target1 = entry - risk * 2;
    const target2 = entry - risk * 3;
    const target3 = entry - risk * 4;

    return {
      symbol,
      type: 'SELL',
      strength: volume.relativeVolume > 1.5 ? 'STRONG' : 'MODERATE',
      strategy: 'EMA Crossover',
      entry,
      stopLoss,
      target1,
      target2,
      target3,
      riskRewardRatio: 2,
      confidence: volume.relativeVolume > 1.5 ? 70 : 55,
      reasons,
      timestamp: new Date(),
      indicators: {
        rsi: indicators.rsi[indicators.rsi.length - 1]?.value || 50,
        macdHistogram: indicators.macd[indicators.macd.length - 1]?.histogram || 0,
        vwapPosition: currentPrice > vwap[vwap.length - 1]?.vwap ? 'above' : 'below',
        trend: 'bearish',
        volume: volume.isHighVolume ? 'high' : 'normal',
      },
    };
  }

  return null;
}

/**
 * Strategy 7: Support/Resistance Breakout with Volume
 */
export function supportResistanceBreakout(ctx: StrategyContext): TradingSignal | null {
  const { candles, symbol, currentPrice, indicators, previousDayHigh, previousDayLow, pivotPoints } = ctx;

  if (candles.length < 20) return null;

  const current = candles[candles.length - 1];
  const volume = indicators.volume[indicators.volume.length - 1];
  const atr = indicators.atr[indicators.atr.length - 1]?.value || currentPrice * 0.01;
  const vwap = indicators.vwap;
  const reasons: string[] = [];

  // BREAKOUT ABOVE RESISTANCE
  if (
    currentPrice > previousDayHigh && // Breaking previous day high
    current.close > current.open && // Bullish candle
    volume?.isHighVolume // Volume confirming
  ) {
    reasons.push(`Breaking above previous day high: $${previousDayHigh.toFixed(2)}`);
    reasons.push('High volume confirming breakout');
    reasons.push('Bullish price action');

    const entry = currentPrice;
    const stopLoss = previousDayHigh - atr;
    const risk = entry - stopLoss;
    const target1 = pivotPoints.r1;
    const target2 = pivotPoints.r2;
    const target3 = pivotPoints.r3;

    return {
      symbol,
      type: 'BUY',
      strength: volume.relativeVolume > 2 ? 'STRONG' : 'MODERATE',
      strategy: 'Resistance Breakout',
      entry,
      stopLoss,
      target1,
      target2,
      target3,
      riskRewardRatio: (target1 - entry) / risk,
      confidence: volume.relativeVolume > 2 ? 75 : 60,
      reasons,
      timestamp: new Date(),
      indicators: {
        rsi: indicators.rsi[indicators.rsi.length - 1]?.value || 50,
        macdHistogram: indicators.macd[indicators.macd.length - 1]?.histogram || 0,
        vwapPosition: currentPrice > vwap[vwap.length - 1]?.vwap ? 'above' : 'below',
        trend: 'bullish',
        volume: 'high',
      },
    };
  }

  // BREAKDOWN BELOW SUPPORT
  if (
    currentPrice < previousDayLow &&
    current.close < current.open &&
    volume?.isHighVolume
  ) {
    reasons.push(`Breaking below previous day low: $${previousDayLow.toFixed(2)}`);
    reasons.push('High volume confirming breakdown');
    reasons.push('Bearish price action');

    const entry = currentPrice;
    const stopLoss = previousDayLow + atr;
    const risk = stopLoss - entry;
    const target1 = pivotPoints.s1;
    const target2 = pivotPoints.s2;
    const target3 = pivotPoints.s3;

    return {
      symbol,
      type: 'SELL',
      strength: volume.relativeVolume > 2 ? 'STRONG' : 'MODERATE',
      strategy: 'Support Breakdown',
      entry,
      stopLoss,
      target1,
      target2,
      target3,
      riskRewardRatio: (entry - target1) / risk,
      confidence: volume.relativeVolume > 2 ? 75 : 60,
      reasons,
      timestamp: new Date(),
      indicators: {
        rsi: indicators.rsi[indicators.rsi.length - 1]?.value || 50,
        macdHistogram: indicators.macd[indicators.macd.length - 1]?.histogram || 0,
        vwapPosition: currentPrice > vwap[vwap.length - 1]?.vwap ? 'above' : 'below',
        trend: 'bearish',
        volume: 'high',
      },
    };
  }

  return null;
}

/**
 * Master Signal Generator
 * Combines all strategies with weighted voting
 */
export function generateSignals(ctx: StrategyContext): TradingSignal[] {
  const strategies = [
    { fn: vwapBounceStrategy, weight: 0.20 },
    { fn: openingRangeBreakout, weight: 0.20 },
    { fn: momentumIgnition, weight: 0.15 },
    { fn: meanReversion, weight: 0.10 },
    { fn: gapAndGo, weight: 0.12 },
    { fn: emaCrossoverStrategy, weight: 0.13 },
    { fn: supportResistanceBreakout, weight: 0.10 },
  ];

  const signals: TradingSignal[] = [];

  for (const { fn, weight } of strategies) {
    try {
      const signal = fn(ctx);
      if (signal) {
        // Adjust confidence by strategy weight
        signal.confidence = signal.confidence * (1 + weight);
        signals.push(signal);
      }
    } catch (error) {
      console.error(`Strategy error:`, error);
    }
  }

  // Sort by confidence (highest first)
  signals.sort((a, b) => b.confidence - a.confidence);

  // Filter to only strong signals (confidence > 60)
  return signals.filter(s => s.confidence > 60);
}

/**
 * Check if market conditions are favorable for trading
 */
export function checkMarketConditions(ctx: StrategyContext): {
  tradeable: boolean;
  reasons: string[];
  recommendation: string;
} {
  const { candles, indicators, currentPrice } = ctx;
  const reasons: string[] = [];
  let tradeable = true;

  // Check volatility (ATR)
  const atr = indicators.atr[indicators.atr.length - 1]?.value;
  const atrPercent = atr ? (atr / currentPrice) * 100 : 0;

  if (atrPercent < 0.5) {
    reasons.push('Low volatility - small moves expected');
    tradeable = false;
  } else if (atrPercent > 3) {
    reasons.push('High volatility - use wider stops');
  }

  // Check volume
  const volume = indicators.volume[indicators.volume.length - 1];
  if (volume?.relativeVolume < 0.7) {
    reasons.push('Low volume - weak conviction in moves');
  }

  // Check trend clarity
  const ema9 = indicators.emas.get(9)!;
  const ema21 = indicators.emas.get(21)!;
  const ema50 = indicators.emas.get(50)!;

  const trendUp = ema9[ema9.length - 1] > ema21[ema21.length - 1] &&
                  ema21[ema21.length - 1] > ema50[ema50.length - 1];
  const trendDown = ema9[ema9.length - 1] < ema21[ema21.length - 1] &&
                    ema21[ema21.length - 1] < ema50[ema50.length - 1];

  if (!trendUp && !trendDown) {
    reasons.push('Choppy/ranging market - trend unclear');
  }

  // Check VWAP position
  const vwap = indicators.vwap[indicators.vwap.length - 1]?.vwap;
  const priceVwapDiff = Math.abs((currentPrice - vwap) / vwap) * 100;

  if (priceVwapDiff < 0.2) {
    reasons.push('Price near VWAP - wait for directional move');
  }

  let recommendation = '';
  if (tradeable) {
    if (trendUp) {
      recommendation = 'Look for LONG opportunities on pullbacks to support';
    } else if (trendDown) {
      recommendation = 'Look for SHORT opportunities on rallies to resistance';
    } else {
      recommendation = 'Wait for clearer trend or trade mean reversion';
    }
  } else {
    recommendation = 'Market conditions not ideal - reduce position size or wait';
  }

  return { tradeable, reasons, recommendation };
}
