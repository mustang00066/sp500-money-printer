/**
 * Signal Engine - Generates trading signals locally in the app
 * Runs 7 professional trading strategies
 */

import { Candle, getCandles, isMarketOpen, WATCHLIST_STOCKS } from './marketData';
import { calculateAllIndicators, IndicatorResult, vwap, atr } from './indicators';
import { TradingSignal } from '../types';

// Strategy weights (should sum to 1.0)
const STRATEGY_WEIGHTS = {
  vwapBounce: 0.20,
  orbBreakout: 0.20,
  momentumIgnition: 0.15,
  meanReversion: 0.10,
  gapAndGo: 0.12,
  emaCrossover: 0.13,
  srBreakout: 0.10,
};

export interface SignalEngineState {
  isRunning: boolean;
  lastScan: Date | null;
  signalsGenerated: number;
  symbolsMonitored: number;
}

let engineState: SignalEngineState = {
  isRunning: false,
  lastScan: null,
  signalsGenerated: 0,
  symbolsMonitored: WATCHLIST_STOCKS.length,
};

/**
 * Analyze a single symbol and generate signals
 */
export async function analyzeSymbol(symbol: string): Promise<TradingSignal[]> {
  const signals: TradingSignal[] = [];

  try {
    // Fetch historical candles (5-minute bars for past 5 days)
    const candles = await getCandles(symbol, 'minute', 5, 5);

    if (candles.length < 50) {
      console.log(`Not enough data for ${symbol}: ${candles.length} candles`);
      return signals;
    }

    // Calculate indicators
    const indicators = calculateAllIndicators(candles);
    const currentPrice = candles[candles.length - 1].close;
    const currentVolume = candles[candles.length - 1].volume;
    const avgVolume = candles.slice(-20).reduce((sum, c) => sum + c.volume, 0) / 20;

    // Run each strategy
    const vwapSignal = checkVwapBounce(symbol, candles, indicators, currentPrice);
    if (vwapSignal) signals.push(vwapSignal);

    const orbSignal = checkOrbBreakout(symbol, candles, indicators, currentPrice, currentVolume, avgVolume);
    if (orbSignal) signals.push(orbSignal);

    const momentumSignal = checkMomentumIgnition(symbol, candles, indicators, currentPrice, currentVolume, avgVolume);
    if (momentumSignal) signals.push(momentumSignal);

    const meanRevSignal = checkMeanReversion(symbol, candles, indicators, currentPrice, currentVolume, avgVolume);
    if (meanRevSignal) signals.push(meanRevSignal);

    const gapSignal = checkGapAndGo(symbol, candles, indicators, currentPrice, currentVolume, avgVolume);
    if (gapSignal) signals.push(gapSignal);

    const emaSignal = checkEmaCrossover(symbol, candles, indicators, currentPrice);
    if (emaSignal) signals.push(emaSignal);

    const srSignal = checkSrBreakout(symbol, candles, indicators, currentPrice, currentVolume, avgVolume);
    if (srSignal) signals.push(srSignal);

  } catch (error) {
    console.error(`Error analyzing ${symbol}:`, error);
  }

  return signals;
}

/**
 * Strategy 1: VWAP Bounce
 * Price bounces off VWAP in the direction of the trend
 */
function checkVwapBounce(
  symbol: string,
  candles: Candle[],
  indicators: IndicatorResult,
  currentPrice: number
): TradingSignal | null {
  const { vwap: vwapValue, ema50, rsi } = indicators;
  const atrValue = indicators.atr;

  if (vwapValue === 0) return null;

  const priceToVwap = (currentPrice - vwapValue) / vwapValue;
  const isNearVwap = Math.abs(priceToVwap) < 0.005; // Within 0.5% of VWAP

  // Bullish: Price bounces up from VWAP, above EMA50, RSI > 40
  if (isNearVwap && currentPrice > ema50 && rsi > 40 && rsi < 70) {
    if (currentPrice > vwapValue) {
      return createSignal(symbol, 'BUY', currentPrice, atrValue, 'VWAP Bounce',
        STRATEGY_WEIGHTS.vwapBounce, indicators);
    }
  }

  // Bearish: Price bounces down from VWAP, below EMA50, RSI < 60
  if (isNearVwap && currentPrice < ema50 && rsi > 30 && rsi < 60) {
    if (currentPrice < vwapValue) {
      return createSignal(symbol, 'SELL', currentPrice, atrValue, 'VWAP Bounce',
        STRATEGY_WEIGHTS.vwapBounce, indicators);
    }
  }

  return null;
}

/**
 * Strategy 2: Opening Range Breakout
 * Trade breakouts of the first 30-minute range
 */
function checkOrbBreakout(
  symbol: string,
  candles: Candle[],
  indicators: IndicatorResult,
  currentPrice: number,
  currentVolume: number,
  avgVolume: number
): TradingSignal | null {
  // Get today's first 6 candles (30 minutes at 5-min intervals)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayCandles = candles.filter(c => c.timestamp >= today.getTime());

  if (todayCandles.length < 7) return null;

  const orbCandles = todayCandles.slice(0, 6);
  const orbHigh = Math.max(...orbCandles.map(c => c.high));
  const orbLow = Math.min(...orbCandles.map(c => c.low));

  const volumeConfirm = currentVolume > avgVolume * 1.5;
  const atrValue = indicators.atr;

  // Bullish breakout
  if (currentPrice > orbHigh && volumeConfirm && indicators.rsi > 50) {
    return createSignal(symbol, 'BUY', currentPrice, atrValue, 'ORB Breakout',
      STRATEGY_WEIGHTS.orbBreakout, indicators);
  }

  // Bearish breakdown
  if (currentPrice < orbLow && volumeConfirm && indicators.rsi < 50) {
    return createSignal(symbol, 'SELL', currentPrice, atrValue, 'ORB Breakout',
      STRATEGY_WEIGHTS.orbBreakout, indicators);
  }

  return null;
}

/**
 * Strategy 3: Momentum Ignition
 * Catch strong directional moves early
 */
function checkMomentumIgnition(
  symbol: string,
  candles: Candle[],
  indicators: IndicatorResult,
  currentPrice: number,
  currentVolume: number,
  avgVolume: number
): TradingSignal | null {
  const { rsi, macd, ema9, ema21 } = indicators;
  const atrValue = indicators.atr;

  const volumeSurge = currentVolume > avgVolume * 2;
  const macdCrossUp = macd.histogram > 0 && macd.macd > macd.signal;
  const macdCrossDown = macd.histogram < 0 && macd.macd < macd.signal;

  // Bullish momentum
  if (rsi > 50 && rsi < 70 && macdCrossUp && volumeSurge && currentPrice > ema9) {
    return createSignal(symbol, 'BUY', currentPrice, atrValue, 'Momentum Ignition',
      STRATEGY_WEIGHTS.momentumIgnition, indicators);
  }

  // Bearish momentum
  if (rsi < 50 && rsi > 30 && macdCrossDown && volumeSurge && currentPrice < ema9) {
    return createSignal(symbol, 'SELL', currentPrice, atrValue, 'Momentum Ignition',
      STRATEGY_WEIGHTS.momentumIgnition, indicators);
  }

  return null;
}

/**
 * Strategy 4: Mean Reversion
 * Fade extended moves at Bollinger Band extremes
 */
function checkMeanReversion(
  symbol: string,
  candles: Candle[],
  indicators: IndicatorResult,
  currentPrice: number,
  currentVolume: number,
  avgVolume: number
): TradingSignal | null {
  const { rsi, bollingerBands, stochastic } = indicators;
  const atrValue = indicators.atr;

  const volumeExhaustion = currentVolume < avgVolume * 0.7;

  // Oversold bounce
  if (bollingerBands.percentB < 0.05 && rsi < 30 && stochastic.k < 20 && volumeExhaustion) {
    return createSignal(symbol, 'BUY', currentPrice, atrValue, 'Mean Reversion',
      STRATEGY_WEIGHTS.meanReversion, indicators);
  }

  // Overbought fade
  if (bollingerBands.percentB > 0.95 && rsi > 70 && stochastic.k > 80 && volumeExhaustion) {
    return createSignal(symbol, 'SELL', currentPrice, atrValue, 'Mean Reversion',
      STRATEGY_WEIGHTS.meanReversion, indicators);
  }

  return null;
}

/**
 * Strategy 5: Gap and Go
 * Trade morning gaps > 2% in direction of gap
 */
function checkGapAndGo(
  symbol: string,
  candles: Candle[],
  indicators: IndicatorResult,
  currentPrice: number,
  currentVolume: number,
  avgVolume: number
): TradingSignal | null {
  // Get yesterday's close and today's open
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayCandles = candles.filter(c => c.timestamp >= today.getTime());
  const yesterdayCandles = candles.filter(c => c.timestamp < today.getTime());

  if (todayCandles.length < 1 || yesterdayCandles.length < 1) return null;

  const yesterdayClose = yesterdayCandles[yesterdayCandles.length - 1].close;
  const todayOpen = todayCandles[0].open;
  const gapPercent = ((todayOpen - yesterdayClose) / yesterdayClose) * 100;

  const atrValue = indicators.atr;
  const volumeConfirm = currentVolume > avgVolume * 1.3;

  // Gap up continuation
  if (gapPercent > 2 && currentPrice > todayOpen && volumeConfirm && indicators.rsi > 50) {
    return createSignal(symbol, 'BUY', currentPrice, atrValue, 'Gap and Go',
      STRATEGY_WEIGHTS.gapAndGo, indicators);
  }

  // Gap down continuation
  if (gapPercent < -2 && currentPrice < todayOpen && volumeConfirm && indicators.rsi < 50) {
    return createSignal(symbol, 'SELL', currentPrice, atrValue, 'Gap and Go',
      STRATEGY_WEIGHTS.gapAndGo, indicators);
  }

  return null;
}

/**
 * Strategy 6: EMA Crossover
 * 9 EMA crossing 21 EMA with trend confirmation
 */
function checkEmaCrossover(
  symbol: string,
  candles: Candle[],
  indicators: IndicatorResult,
  currentPrice: number
): TradingSignal | null {
  const { ema9, ema21, ema50, rsi } = indicators;
  const atrValue = indicators.atr;

  // Bullish: 9 EMA > 21 EMA, price > 50 EMA
  if (ema9 > ema21 && currentPrice > ema50 && rsi > 45 && rsi < 70) {
    // Check if crossover just happened (9 EMA was below 21 EMA recently)
    const recentCandles = candles.slice(-10);
    const closes = recentCandles.map(c => c.close);
    // Simplified check
    if (ema9 - ema21 < ema21 * 0.005) { // Within 0.5%, recent crossover
      return createSignal(symbol, 'BUY', currentPrice, atrValue, 'EMA Crossover',
        STRATEGY_WEIGHTS.emaCrossover, indicators);
    }
  }

  // Bearish: 9 EMA < 21 EMA, price < 50 EMA
  if (ema9 < ema21 && currentPrice < ema50 && rsi > 30 && rsi < 55) {
    if (ema21 - ema9 < ema21 * 0.005) {
      return createSignal(symbol, 'SELL', currentPrice, atrValue, 'EMA Crossover',
        STRATEGY_WEIGHTS.emaCrossover, indicators);
    }
  }

  return null;
}

/**
 * Strategy 7: Support/Resistance Breakout
 * Break above prev day high or below prev day low
 */
function checkSrBreakout(
  symbol: string,
  candles: Candle[],
  indicators: IndicatorResult,
  currentPrice: number,
  currentVolume: number,
  avgVolume: number
): TradingSignal | null {
  // Get yesterday's high/low
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterdayCandles = candles.filter(c => c.timestamp < today.getTime());

  if (yesterdayCandles.length < 10) return null;

  // Get yesterday's candles only
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);

  const prevDayCandles = yesterdayCandles.filter(c => c.timestamp >= yesterday.getTime());
  if (prevDayCandles.length < 5) return null;

  const prevDayHigh = Math.max(...prevDayCandles.map(c => c.high));
  const prevDayLow = Math.min(...prevDayCandles.map(c => c.low));

  const atrValue = indicators.atr;
  const volumeConfirm = currentVolume > avgVolume * 1.5;

  // Breakout above resistance
  if (currentPrice > prevDayHigh && volumeConfirm && indicators.rsi > 50) {
    return createSignal(symbol, 'BUY', currentPrice, atrValue, 'S/R Breakout',
      STRATEGY_WEIGHTS.srBreakout, indicators);
  }

  // Breakdown below support
  if (currentPrice < prevDayLow && volumeConfirm && indicators.rsi < 50) {
    return createSignal(symbol, 'SELL', currentPrice, atrValue, 'S/R Breakout',
      STRATEGY_WEIGHTS.srBreakout, indicators);
  }

  return null;
}

/**
 * Create a trading signal with proper risk management
 */
function createSignal(
  symbol: string,
  type: 'BUY' | 'SELL',
  entry: number,
  atrValue: number,
  strategy: string,
  weight: number,
  indicators: IndicatorResult
): TradingSignal {
  // Use ATR for stop loss and take profit
  const stopLossDistance = atrValue * 1.5;
  const takeProfitDistance = atrValue * 3;

  const stopLoss = type === 'BUY'
    ? entry - stopLossDistance
    : entry + stopLossDistance;

  const takeProfit = type === 'BUY'
    ? entry + takeProfitDistance
    : entry - takeProfitDistance;

  // Calculate confidence based on multiple factors
  let confidence = 50;

  // RSI confirmation
  if (type === 'BUY' && indicators.rsi > 50 && indicators.rsi < 65) confidence += 10;
  if (type === 'SELL' && indicators.rsi < 50 && indicators.rsi > 35) confidence += 10;

  // MACD confirmation
  if (type === 'BUY' && indicators.macd.histogram > 0) confidence += 10;
  if (type === 'SELL' && indicators.macd.histogram < 0) confidence += 10;

  // EMA alignment
  if (type === 'BUY' && indicators.ema9 > indicators.ema21) confidence += 10;
  if (type === 'SELL' && indicators.ema9 < indicators.ema21) confidence += 10;

  // Strategy weight bonus
  confidence += weight * 30;

  // Cap confidence
  confidence = Math.min(95, Math.max(40, confidence));

  // Determine strength
  let strength: 'WEAK' | 'MODERATE' | 'STRONG' = 'WEAK';
  if (confidence >= 70) strength = 'STRONG';
  else if (confidence >= 55) strength = 'MODERATE';

  return {
    symbol,
    type,
    entry: Math.round(entry * 100) / 100,
    stopLoss: Math.round(stopLoss * 100) / 100,
    takeProfit: Math.round(takeProfit * 100) / 100,
    confidence: Math.round(confidence),
    strength,
    strategy,
    timestamp: Date.now(),
    indicators: {
      rsi: Math.round(indicators.rsi * 10) / 10,
      macd: Math.round(indicators.macd.histogram * 1000) / 1000,
      vwap: Math.round(indicators.vwap * 100) / 100,
    },
  };
}

/**
 * Scan all watchlist symbols for signals
 */
export async function scanMarket(
  onSignal: (signal: TradingSignal) => void,
  onProgress?: (current: number, total: number) => void
): Promise<TradingSignal[]> {
  const allSignals: TradingSignal[] = [];
  const symbols = WATCHLIST_STOCKS;

  engineState.isRunning = true;

  for (let i = 0; i < symbols.length; i++) {
    const symbol = symbols[i];

    try {
      const signals = await analyzeSymbol(symbol);

      for (const signal of signals) {
        allSignals.push(signal);
        onSignal(signal);
      }

      if (onProgress) {
        onProgress(i + 1, symbols.length);
      }

      // Small delay between symbols to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      console.error(`Error scanning ${symbol}:`, error);
    }
  }

  engineState.isRunning = false;
  engineState.lastScan = new Date();
  engineState.signalsGenerated += allSignals.length;

  return allSignals;
}

/**
 * Get engine state
 */
export function getEngineState(): SignalEngineState {
  return { ...engineState };
}

/**
 * Check if engine is running
 */
export function isEngineRunning(): boolean {
  return engineState.isRunning;
}
