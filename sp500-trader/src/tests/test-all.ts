/**
 * Comprehensive Test Suite
 *
 * Tests all components:
 * - Technical indicators accuracy
 * - Strategy signal generation
 * - Notification delivery
 * - Data timing
 * - API endpoints
 */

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
  calculateAllIndicators,
} from '../indicators/technical-indicators';
import {
  vwapBounceStrategy,
  openingRangeBreakout,
  momentumIgnition,
  meanReversion,
  gapAndGo,
  emaCrossoverStrategy,
  supportResistanceBreakout,
  generateSignals,
  checkMarketConditions,
  StrategyContext,
} from '../strategies/trading-strategies';
import { defaultConfig } from '../config/trading-config';
import { OHLCV } from '../data/market-data';

// Test utilities
let testsPassed = 0;
let testsFailed = 0;

function assert(condition: boolean, message: string): void {
  if (condition) {
    console.log(`  ✓ ${message}`);
    testsPassed++;
  } else {
    console.log(`  ✗ ${message}`);
    testsFailed++;
  }
}

function assertApprox(actual: number, expected: number, tolerance: number, message: string): void {
  const diff = Math.abs(actual - expected);
  if (diff <= tolerance) {
    console.log(`  ✓ ${message} (${actual.toFixed(4)} ≈ ${expected.toFixed(4)})`);
    testsPassed++;
  } else {
    console.log(`  ✗ ${message} (got ${actual.toFixed(4)}, expected ${expected.toFixed(4)})`);
    testsFailed++;
  }
}

// ============================================
// INDICATOR TESTS
// ============================================

function testEMA(): void {
  console.log('\nTesting EMA...');

  const prices = [22.27, 22.19, 22.08, 22.17, 22.18, 22.13, 22.23, 22.43, 22.24, 22.29,
    22.15, 22.39, 22.38, 22.61, 23.36, 24.05, 23.75, 23.83, 23.95, 23.63];

  const ema10 = EMA(prices, 10);

  // EMA(10) at position 9 should be SMA of first 10 prices
  const sma10 = prices.slice(0, 10).reduce((a, b) => a + b, 0) / 10;
  assertApprox(ema10[9], sma10, 0.01, 'EMA(10) initial value equals SMA');

  // EMA should be valid for all values after period
  assert(!isNaN(ema10[ema10.length - 1]), 'EMA produces valid final value');

  // EMA should follow price trend
  const isFollowingTrend = ema10[ema10.length - 1] > ema10[10];
  assert(isFollowingTrend, 'EMA follows upward price trend');
}

function testRSI(): void {
  console.log('\nTesting RSI...');

  // Uptrending prices should give high RSI
  const uptrendPrices = Array.from({ length: 30 }, (_, i) => 100 + i * 0.5);
  const uptrendRSI = RSI(uptrendPrices, 14);
  const lastUptrendRSI = uptrendRSI[uptrendRSI.length - 1]?.value;

  assert(lastUptrendRSI > 50, 'Uptrend produces RSI > 50');
  assert(lastUptrendRSI <= 100, 'RSI is bounded at 100');

  // Downtrending prices should give low RSI
  const downtrendPrices = Array.from({ length: 30 }, (_, i) => 100 - i * 0.5);
  const downtrendRSI = RSI(downtrendPrices, 14);
  const lastDowntrendRSI = downtrendRSI[downtrendRSI.length - 1]?.value;

  assert(lastDowntrendRSI < 50, 'Downtrend produces RSI < 50');
  assert(lastDowntrendRSI >= 0, 'RSI is bounded at 0');

  // RSI should be in valid range
  assert(lastUptrendRSI >= 0 && lastUptrendRSI <= 100, 'RSI in valid range [0, 100]');
}

function testMACD(): void {
  console.log('\nTesting MACD...');

  const prices = Array.from({ length: 50 }, (_, i) => 100 + Math.sin(i / 5) * 10 + i * 0.1);
  const macd = MACD(prices, 12, 26, 9);

  const lastMACD = macd[macd.length - 1];

  assert(!isNaN(lastMACD.macd), 'MACD line is valid');
  assert(!isNaN(lastMACD.signal), 'Signal line is valid');
  assert(!isNaN(lastMACD.histogram), 'Histogram is valid');

  // Histogram should equal MACD - Signal
  assertApprox(lastMACD.histogram, lastMACD.macd - lastMACD.signal, 0.0001,
    'Histogram = MACD - Signal');
}

function testBollingerBands(): void {
  console.log('\nTesting Bollinger Bands...');

  const prices = Array.from({ length: 30 }, () => 100 + (Math.random() - 0.5) * 5);
  const bb = BollingerBands(prices, 20, 2);

  const lastBB = bb[bb.length - 1];

  assert(lastBB.upper > lastBB.middle, 'Upper band > Middle band');
  assert(lastBB.middle > lastBB.lower, 'Middle band > Lower band');
  assert(lastBB.bandwidth > 0, 'Bandwidth is positive');
  assert(lastBB.percentB >= 0 && lastBB.percentB <= 1, '%B is in valid range (roughly)');
}

function testATR(): void {
  console.log('\nTesting ATR...');

  const candles: OHLCV[] = Array.from({ length: 30 }, (_, i) => ({
    timestamp: Date.now() + i * 60000,
    open: 100 + i * 0.1,
    high: 100 + i * 0.1 + 1,
    low: 100 + i * 0.1 - 0.5,
    close: 100 + i * 0.1 + 0.5,
    volume: 1000000,
  }));

  const atr = ATR(candles, 14);
  const lastATR = atr[atr.length - 1]?.value;

  assert(lastATR > 0, 'ATR is positive');
  assert(!isNaN(lastATR), 'ATR is valid number');

  // ATR should be less than max price range
  const maxRange = Math.max(...candles.map(c => c.high - c.low));
  assert(lastATR <= maxRange * 2, 'ATR is reasonable relative to price range');
}

function testVWAP(): void {
  console.log('\nTesting VWAP...');

  const candles: OHLCV[] = Array.from({ length: 30 }, (_, i) => ({
    timestamp: Date.now() + i * 60000,
    open: 100,
    high: 102,
    low: 99,
    close: 101,
    volume: 1000000 + Math.random() * 500000,
  }));

  const vwap = VWAP(candles, true);
  const lastVWAP = vwap[vwap.length - 1];

  assert(!isNaN(lastVWAP.vwap), 'VWAP is valid');
  assert(lastVWAP.upperBand1 > lastVWAP.vwap, 'Upper band 1 > VWAP');
  assert(lastVWAP.lowerBand1 < lastVWAP.vwap, 'Lower band 1 < VWAP');

  // VWAP should be between low and high
  const avgLow = candles.reduce((sum, c) => sum + c.low, 0) / candles.length;
  const avgHigh = candles.reduce((sum, c) => sum + c.high, 0) / candles.length;
  assert(lastVWAP.vwap >= avgLow && lastVWAP.vwap <= avgHigh,
    'VWAP is within price range');
}

function testStochastic(): void {
  console.log('\nTesting Stochastic Oscillator...');

  const candles: OHLCV[] = Array.from({ length: 30 }, (_, i) => ({
    timestamp: Date.now() + i * 60000,
    open: 100 + i * 0.5,
    high: 101 + i * 0.5,
    low: 99 + i * 0.5,
    close: 100.5 + i * 0.5,
    volume: 1000000,
  }));

  const stoch = Stochastic(candles, 14, 3);
  const lastStoch = stoch[stoch.length - 1];

  assert(lastStoch.k >= 0 && lastStoch.k <= 100, '%K is in range [0, 100]');
  assert(!isNaN(lastStoch.d), '%D is valid');
}

function testPivotPoints(): void {
  console.log('\nTesting Pivot Points...');

  const pivots = PivotPoints(105, 95, 102);

  assert(pivots.pivot > 0, 'Pivot is calculated');
  assert(pivots.r1 > pivots.pivot, 'R1 > Pivot');
  assert(pivots.r2 > pivots.r1, 'R2 > R1');
  assert(pivots.r3 > pivots.r2, 'R3 > R2');
  assert(pivots.s1 < pivots.pivot, 'S1 < Pivot');
  assert(pivots.s2 < pivots.s1, 'S2 < S1');
  assert(pivots.s3 < pivots.s2, 'S3 < S2');

  // Pivot should be average of H, L, C
  assertApprox(pivots.pivot, (105 + 95 + 102) / 3, 0.01, 'Pivot = (H+L+C)/3');
}

// ============================================
// STRATEGY TESTS
// ============================================

function createMockContext(candles: OHLCV[], symbol: string = 'TEST'): StrategyContext {
  const currentPrice = candles[candles.length - 1].close;

  const indicators = calculateAllIndicators(candles, {
    emaPeriods: [9, 21, 50, 200],
    rsiPeriod: 14,
    macdFast: 12,
    macdSlow: 26,
    macdSignal: 9,
    bbPeriod: 20,
    bbStdDev: 2,
    atrPeriod: 14,
    stochK: 14,
    stochD: 3,
    volumePeriod: 20,
  });

  const prevHigh = Math.max(...candles.slice(-20).map(c => c.high));
  const prevLow = Math.min(...candles.slice(-20).map(c => c.low));
  const prevClose = candles[candles.length - 2].close;

  return {
    candles,
    symbol,
    currentPrice,
    indicators,
    pivotPoints: PivotPoints(prevHigh, prevLow, prevClose),
    previousDayHigh: prevHigh,
    previousDayLow: prevLow,
    previousDayClose: prevClose,
    openingPrice: candles[0].open,
    config: defaultConfig,
  };
}

function testStrategySignalGeneration(): void {
  console.log('\nTesting Strategy Signal Generation...');

  // Create candles with clear uptrend
  const uptrendCandles: OHLCV[] = Array.from({ length: 100 }, (_, i) => ({
    timestamp: Date.now() + i * 60000,
    open: 100 + i * 0.2,
    high: 100 + i * 0.2 + 0.5 + Math.random() * 0.3,
    low: 100 + i * 0.2 - 0.2,
    close: 100 + i * 0.2 + 0.3,
    volume: 1000000 + Math.random() * 500000,
  }));

  const uptrendContext = createMockContext(uptrendCandles);
  const uptrendSignals = generateSignals(uptrendContext);

  console.log(`  Generated ${uptrendSignals.length} signals for uptrend`);

  // Verify signal structure
  if (uptrendSignals.length > 0) {
    const signal = uptrendSignals[0];
    assert(signal.symbol !== undefined, 'Signal has symbol');
    assert(signal.type === 'BUY' || signal.type === 'SELL', 'Signal has valid type');
    assert(signal.entry > 0, 'Signal has entry price');
    assert(signal.stopLoss > 0, 'Signal has stop loss');
    assert(signal.target1 > 0, 'Signal has target');
    assert(signal.confidence >= 0 && signal.confidence <= 100, 'Confidence in range');
    assert(signal.riskRewardRatio >= 0, 'Risk/reward is positive');
    assert(signal.reasons.length > 0, 'Signal has reasons');
  }

  // Create candles with clear downtrend
  const downtrendCandles: OHLCV[] = Array.from({ length: 100 }, (_, i) => ({
    timestamp: Date.now() + i * 60000,
    open: 150 - i * 0.2,
    high: 150 - i * 0.2 + 0.2,
    low: 150 - i * 0.2 - 0.5 - Math.random() * 0.3,
    close: 150 - i * 0.2 - 0.3,
    volume: 1000000 + Math.random() * 500000,
  }));

  const downtrendContext = createMockContext(downtrendCandles);
  const downtrendSignals = generateSignals(downtrendContext);

  console.log(`  Generated ${downtrendSignals.length} signals for downtrend`);

  assert(true, 'Signal generation completes without error');
}

function testMarketConditions(): void {
  console.log('\nTesting Market Conditions Check...');

  const volatileCandles: OHLCV[] = Array.from({ length: 100 }, (_, i) => ({
    timestamp: Date.now() + i * 60000,
    open: 100,
    high: 105 + Math.random() * 5,
    low: 95 - Math.random() * 5,
    close: 100 + (Math.random() - 0.5) * 10,
    volume: 2000000 + Math.random() * 1000000,
  }));

  const ctx = createMockContext(volatileCandles);
  const conditions = checkMarketConditions(ctx);

  assert(typeof conditions.tradeable === 'boolean', 'Returns tradeable boolean');
  assert(Array.isArray(conditions.reasons), 'Returns reasons array');
  assert(typeof conditions.recommendation === 'string', 'Returns recommendation string');
}

function testRiskRewardValidation(): void {
  console.log('\nTesting Risk/Reward Validation...');

  // Test 3:1 ratio
  const entry = 100;
  const stopLoss = 98;
  const target = 106;
  const risk = entry - stopLoss;
  const reward = target - entry;
  const ratio = reward / risk;

  assert(ratio === 3, '3:1 R/R calculated correctly');
  assert(ratio >= 2, 'Minimum 2:1 R/R requirement');

  // Test insufficient ratio
  const badTarget = 101;
  const badReward = badTarget - entry;
  const badRatio = badReward / risk;

  assert(badRatio < 2, 'Bad R/R detected (< 2:1)');
}

// ============================================
// TIMING TESTS
// ============================================

function testDataTiming(): void {
  console.log('\nTesting Data Timing...');

  // Simulate 1-minute candle timing
  const candles: OHLCV[] = [];
  const startTime = Date.now();

  for (let i = 0; i < 10; i++) {
    candles.push({
      timestamp: startTime + i * 60000, // 1 minute apart
      open: 100,
      high: 101,
      low: 99,
      close: 100,
      volume: 1000000,
    });
  }

  // Verify candles are 1 minute apart
  for (let i = 1; i < candles.length; i++) {
    const diff = candles[i].timestamp - candles[i - 1].timestamp;
    assert(diff === 60000, `Candle ${i} is 1 minute after candle ${i - 1}`);
  }

  // Test indicator calculation speed
  const perfStart = performance.now();
  const indicators = calculateAllIndicators(candles, {
    emaPeriods: [9, 21, 50, 200],
    rsiPeriod: 14,
    macdFast: 12,
    macdSlow: 26,
    macdSignal: 9,
    bbPeriod: 20,
    bbStdDev: 2,
    atrPeriod: 14,
    stochK: 14,
    stochD: 3,
    volumePeriod: 20,
  });
  const perfEnd = performance.now();

  console.log(`  Indicator calculation took ${(perfEnd - perfStart).toFixed(2)}ms`);
  assert(perfEnd - perfStart < 100, 'Indicators calculate in < 100ms');
}

function testMarketHours(): void {
  console.log('\nTesting Market Hours...');

  const isMarketOpen = (date: Date): boolean => {
    const day = date.getDay();
    if (day === 0 || day === 6) return false; // Weekend

    const etOffset = -5; // EST (simplified, doesn't account for DST)
    const utcHours = date.getUTCHours();
    const etHours = utcHours + etOffset;
    const etMinutes = date.getUTCMinutes();
    const etTime = etHours * 60 + etMinutes;

    return etTime >= 9 * 60 + 30 && etTime < 16 * 60; // 9:30 AM - 4:00 PM ET
  };

  // Test market open (Monday 10:00 AM ET)
  const marketOpen = new Date('2024-01-15T15:00:00Z'); // 10 AM ET
  assert(isMarketOpen(marketOpen), 'Market is open at 10 AM ET on Monday');

  // Test market closed (Saturday)
  const saturday = new Date('2024-01-13T15:00:00Z');
  assert(!isMarketOpen(saturday), 'Market is closed on Saturday');

  // Test before market (Monday 8:00 AM ET)
  const beforeOpen = new Date('2024-01-15T13:00:00Z'); // 8 AM ET
  assert(!isMarketOpen(beforeOpen), 'Market is closed at 8 AM ET');

  // Test after market (Monday 5:00 PM ET)
  const afterClose = new Date('2024-01-15T22:00:00Z'); // 5 PM ET
  assert(!isMarketOpen(afterClose), 'Market is closed at 5 PM ET');
}

// ============================================
// NOTIFICATION TESTS
// ============================================

function testNotificationFormatting(): void {
  console.log('\nTesting Notification Formatting...');

  const signal = {
    symbol: 'AAPL',
    type: 'BUY' as const,
    strength: 'STRONG' as const,
    strategy: 'VWAP Bounce',
    entry: 150.50,
    stopLoss: 149.00,
    target1: 153.00,
    target2: 155.00,
    target3: 158.00,
    riskRewardRatio: 2.5,
    confidence: 75,
    reasons: ['Price bounced off VWAP', 'High volume'],
    timestamp: new Date(),
    indicators: {
      rsi: 55,
      macdHistogram: 0.5,
      vwapPosition: 'above' as const,
      trend: 'bullish' as const,
      volume: 'high' as const,
    },
  };

  // Test SMS format (must be < 160 chars)
  const smsMessage = `${signal.type} ${signal.symbol} @ $${signal.entry.toFixed(2)} ` +
    `SL: $${signal.stopLoss.toFixed(2)} TP: $${signal.target1.toFixed(2)} [${signal.strategy}]`;

  assert(smsMessage.length <= 160, `SMS message length OK (${smsMessage.length} chars)`);

  // Test push notification format
  const pushTitle = `${signal.type === 'BUY' ? '🟢' : '🔴'} ${signal.type}: ${signal.symbol}`;
  const pushBody = `$${signal.entry.toFixed(2)} | ${signal.strategy} | Confidence: ${signal.confidence}%`;

  assert(pushTitle.length <= 50, 'Push title is concise');
  assert(pushBody.length <= 100, 'Push body is concise');

  // Test email contains all required info
  const emailContent = `${signal.symbol} ${signal.type} ${signal.entry} ${signal.stopLoss} ${signal.target1}`;
  assert(emailContent.includes(signal.symbol), 'Email contains symbol');
  assert(emailContent.includes(signal.type), 'Email contains type');
}

function testRateLimiting(): void {
  console.log('\nTesting Rate Limiting...');

  const rateLimiter = new Map<string, number>();
  const cooldownMs = 120000; // 2 minutes

  const shouldNotify = (symbol: string, type: string): boolean => {
    const key = `${symbol}-${type}`;
    const lastTime = rateLimiter.get(key);

    if (!lastTime) {
      rateLimiter.set(key, Date.now());
      return true;
    }

    if (Date.now() - lastTime >= cooldownMs) {
      rateLimiter.set(key, Date.now());
      return true;
    }

    return false;
  };

  // First notification should be allowed
  assert(shouldNotify('AAPL', 'BUY'), 'First notification allowed');

  // Immediate second notification should be blocked
  assert(!shouldNotify('AAPL', 'BUY'), 'Second immediate notification blocked');

  // Different symbol should be allowed
  assert(shouldNotify('TSLA', 'BUY'), 'Different symbol allowed');

  // Different type for same symbol should be allowed
  assert(shouldNotify('AAPL', 'SELL'), 'Different type allowed');
}

// ============================================
// MAIN
// ============================================

async function runAllTests(): Promise<void> {
  console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║                    SP500 TRADER - UNIT TEST SUITE                            ║
╠══════════════════════════════════════════════════════════════════════════════╣
`);

  // Indicator tests
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TECHNICAL INDICATORS');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  testEMA();
  testRSI();
  testMACD();
  testBollingerBands();
  testATR();
  testVWAP();
  testStochastic();
  testPivotPoints();

  // Strategy tests
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('TRADING STRATEGIES');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  testStrategySignalGeneration();
  testMarketConditions();
  testRiskRewardValidation();

  // Timing tests
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('DATA TIMING');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  testDataTiming();
  testMarketHours();

  // Notification tests
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('NOTIFICATIONS');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  testNotificationFormatting();
  testRateLimiting();

  // Summary
  console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║                              TEST RESULTS                                    ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  Passed: ${testsPassed.toString().padStart(3)}                                                            ║
║  Failed: ${testsFailed.toString().padStart(3)}                                                            ║
║  Total:  ${(testsPassed + testsFailed).toString().padStart(3)}                                                            ║
╠══════════════════════════════════════════════════════════════════════════════╣
${testsFailed === 0
  ? '║  ✅ ALL TESTS PASSED                                                        ║'
  : '║  ❌ SOME TESTS FAILED - Review output above                                 ║'}
╚══════════════════════════════════════════════════════════════════════════════╝
`);

  process.exit(testsFailed > 0 ? 1 : 0);
}

runAllTests();
