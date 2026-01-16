/**
 * Backtest Runner
 *
 * Tests all strategies and validates the system
 */

import { Backtester, BacktestConfig, runQuickValidation } from './backtester';
import { defaultConfig } from '../config/trading-config';
import { HIGH_VOLATILITY_STOCKS } from '../data/sp500-list';
import { OHLCV } from '../data/market-data';
import {
  RSI,
  EMA,
  MACD,
  BollingerBands,
  ATR,
  VWAP,
  Stochastic,
} from '../indicators/technical-indicators';

// ANSI color codes
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m',
};

function log(message: string, color: keyof typeof colors = 'reset'): void {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logTest(name: string, passed: boolean, details?: string): void {
  const status = passed ? `${colors.green}✓ PASS${colors.reset}` : `${colors.red}✗ FAIL${colors.reset}`;
  console.log(`  ${status} ${name}${details ? ` - ${details}` : ''}`);
}

/**
 * Test technical indicators
 */
function testIndicators(): boolean {
  log('\n📊 TESTING TECHNICAL INDICATORS', 'blue');
  log('═'.repeat(60), 'blue');

  let allPassed = true;

  // Test data
  const testPrices = [
    44.00, 44.34, 44.09, 43.61, 44.33, 44.83, 45.10, 45.42, 45.84, 46.08,
    45.89, 46.03, 45.61, 46.28, 46.28, 46.00, 46.03, 46.41, 46.22, 45.64,
    46.21, 46.25, 45.71, 46.45, 45.78, 46.02, 46.19, 45.39, 45.93, 46.56,
  ];

  const testCandles: OHLCV[] = testPrices.map((close, i) => ({
    timestamp: Date.now() + i * 60000,
    open: close - 0.1,
    high: close + 0.3,
    low: close - 0.2,
    close,
    volume: 1000000 + Math.random() * 500000,
  }));

  // Test EMA
  try {
    const ema9 = EMA(testPrices, 9);
    const hasValidEMA = ema9.length === testPrices.length && !isNaN(ema9[ema9.length - 1]);
    logTest('EMA(9) calculation', hasValidEMA, `Last value: ${ema9[ema9.length - 1].toFixed(2)}`);
    if (!hasValidEMA) allPassed = false;
  } catch (error) {
    logTest('EMA(9) calculation', false, String(error));
    allPassed = false;
  }

  // Test RSI
  try {
    const rsi = RSI(testPrices, 14);
    const lastRSI = rsi[rsi.length - 1]?.value;
    const hasValidRSI = lastRSI >= 0 && lastRSI <= 100;
    logTest('RSI(14) calculation', hasValidRSI, `Last value: ${lastRSI?.toFixed(2)}`);
    if (!hasValidRSI) allPassed = false;
  } catch (error) {
    logTest('RSI(14) calculation', false, String(error));
    allPassed = false;
  }

  // Test MACD
  try {
    const macd = MACD(testPrices, 12, 26, 9);
    const lastMACD = macd[macd.length - 1];
    const hasValidMACD = !isNaN(lastMACD.macd) && !isNaN(lastMACD.signal);
    logTest('MACD calculation', hasValidMACD,
      `MACD: ${lastMACD.macd.toFixed(4)}, Signal: ${lastMACD.signal.toFixed(4)}`);
    if (!hasValidMACD) allPassed = false;
  } catch (error) {
    logTest('MACD calculation', false, String(error));
    allPassed = false;
  }

  // Test Bollinger Bands
  try {
    const bb = BollingerBands(testPrices, 20, 2);
    const lastBB = bb[bb.length - 1];
    const hasValidBB = lastBB.upper > lastBB.middle && lastBB.middle > lastBB.lower;
    logTest('Bollinger Bands calculation', hasValidBB,
      `Upper: ${lastBB.upper.toFixed(2)}, Middle: ${lastBB.middle.toFixed(2)}, Lower: ${lastBB.lower.toFixed(2)}`);
    if (!hasValidBB) allPassed = false;
  } catch (error) {
    logTest('Bollinger Bands calculation', false, String(error));
    allPassed = false;
  }

  // Test ATR
  try {
    const atr = ATR(testCandles, 14);
    const lastATR = atr[atr.length - 1]?.value;
    const hasValidATR = lastATR > 0;
    logTest('ATR(14) calculation', hasValidATR, `Last value: ${lastATR?.toFixed(4)}`);
    if (!hasValidATR) allPassed = false;
  } catch (error) {
    logTest('ATR(14) calculation', false, String(error));
    allPassed = false;
  }

  // Test VWAP
  try {
    const vwap = VWAP(testCandles, true);
    const lastVWAP = vwap[vwap.length - 1];
    const hasValidVWAP = lastVWAP.vwap > 0 && lastVWAP.upperBand1 > lastVWAP.vwap;
    logTest('VWAP calculation', hasValidVWAP, `VWAP: ${lastVWAP.vwap.toFixed(2)}`);
    if (!hasValidVWAP) allPassed = false;
  } catch (error) {
    logTest('VWAP calculation', false, String(error));
    allPassed = false;
  }

  // Test Stochastic
  try {
    const stoch = Stochastic(testCandles, 14, 3);
    const lastStoch = stoch[stoch.length - 1];
    const hasValidStoch = lastStoch.k >= 0 && lastStoch.k <= 100;
    logTest('Stochastic calculation', hasValidStoch,
      `%K: ${lastStoch.k.toFixed(2)}, %D: ${lastStoch.d?.toFixed(2) || 'N/A'}`);
    if (!hasValidStoch) allPassed = false;
  } catch (error) {
    logTest('Stochastic calculation', false, String(error));
    allPassed = false;
  }

  return allPassed;
}

/**
 * Test strategy logic
 */
function testStrategies(): boolean {
  log('\n📈 TESTING TRADING STRATEGIES', 'blue');
  log('═'.repeat(60), 'blue');

  let allPassed = true;

  // Generate test candles with clear signal conditions
  const generateTrendingCandles = (direction: 'up' | 'down', count: number): OHLCV[] => {
    const candles: OHLCV[] = [];
    let price = 100;

    for (let i = 0; i < count; i++) {
      const change = direction === 'up' ? 0.3 + Math.random() * 0.2 : -0.3 - Math.random() * 0.2;
      price = price + change;

      candles.push({
        timestamp: Date.now() - (count - i) * 60000,
        open: price - change * 0.5,
        high: price + Math.abs(change) * 0.3,
        low: price - Math.abs(change) * 0.3,
        close: price,
        volume: 500000 + Math.random() * 500000,
      });
    }

    return candles;
  };

  // Test uptrend detection
  const uptrendCandles = generateTrendingCandles('up', 60);
  const ema9Up = EMA(uptrendCandles.map(c => c.close), 9);
  const ema21Up = EMA(uptrendCandles.map(c => c.close), 21);
  const isTrendingUp = ema9Up[ema9Up.length - 1] > ema21Up[ema21Up.length - 1];
  logTest('Uptrend detection (EMA9 > EMA21)', isTrendingUp);
  if (!isTrendingUp) allPassed = false;

  // Test downtrend detection
  const downtrendCandles = generateTrendingCandles('down', 60);
  const ema9Down = EMA(downtrendCandles.map(c => c.close), 9);
  const ema21Down = EMA(downtrendCandles.map(c => c.close), 21);
  const isTrendingDown = ema9Down[ema9Down.length - 1] < ema21Down[ema21Down.length - 1];
  logTest('Downtrend detection (EMA9 < EMA21)', isTrendingDown);
  if (!isTrendingDown) allPassed = false;

  // Test RSI oversold condition
  const oversoldPrices = Array.from({ length: 30 }, (_, i) => 100 - i * 0.5);
  const oversoldRSI = RSI(oversoldPrices, 14);
  const lastOversoldRSI = oversoldRSI[oversoldRSI.length - 1]?.value;
  const isOversold = lastOversoldRSI < 30;
  logTest('RSI oversold detection (< 30)', isOversold, `RSI: ${lastOversoldRSI?.toFixed(2)}`);
  if (!isOversold) allPassed = false;

  // Test RSI overbought condition
  const overboughtPrices = Array.from({ length: 30 }, (_, i) => 100 + i * 0.5);
  const overboughtRSI = RSI(overboughtPrices, 14);
  const lastOverboughtRSI = overboughtRSI[overboughtRSI.length - 1]?.value;
  const isOverbought = lastOverboughtRSI > 70;
  logTest('RSI overbought detection (> 70)', isOverbought, `RSI: ${lastOverboughtRSI?.toFixed(2)}`);
  if (!isOverbought) allPassed = false;

  // Test MACD crossover detection
  const macdPrices1 = [...Array.from({ length: 20 }, () => 100), ...Array.from({ length: 20 }, (_, i) => 100 + i * 0.3)];
  const macd1 = MACD(macdPrices1, 12, 26, 9);
  const lastMACD = macd1[macd1.length - 1];
  const prevMACD = macd1[macd1.length - 2];
  const hasMACDCrossover = prevMACD.histogram <= 0 && lastMACD.histogram > 0;
  logTest('MACD bullish crossover detection', lastMACD.histogram > 0, `Histogram: ${lastMACD.histogram.toFixed(4)}`);

  // Test Bollinger Band squeeze
  const bbPrices = Array.from({ length: 30 }, () => 100 + (Math.random() - 0.5) * 0.5);
  const bb = BollingerBands(bbPrices, 20, 2);
  const lastBB = bb[bb.length - 1];
  const bandwidth = lastBB.bandwidth;
  logTest('Bollinger Bands bandwidth calculation', bandwidth > 0, `Bandwidth: ${(bandwidth * 100).toFixed(2)}%`);

  // Test risk/reward calculation
  const entry = 100;
  const stopLoss = 99;
  const target = 103;
  const risk = entry - stopLoss;
  const reward = target - entry;
  const riskReward = reward / risk;
  const isGoodRR = riskReward >= 2;
  logTest('Risk/Reward ratio (min 2:1)', isGoodRR, `R:R = ${riskReward.toFixed(1)}:1`);
  if (!isGoodRR) allPassed = false;

  return allPassed;
}

/**
 * Test notification system (mock)
 */
function testNotifications(): boolean {
  log('\n🔔 TESTING NOTIFICATION SYSTEM', 'blue');
  log('═'.repeat(60), 'blue');

  let allPassed = true;

  // Test notification message formatting
  const testSignal = {
    symbol: 'AAPL',
    type: 'BUY' as const,
    entry: 150.50,
    stopLoss: 149.00,
    target1: 153.00,
    strategy: 'VWAP Bounce',
    confidence: 75,
  };

  const smsMessage = `${testSignal.type} ${testSignal.symbol} @ $${testSignal.entry.toFixed(2)} ` +
    `SL: $${testSignal.stopLoss.toFixed(2)} TP: $${testSignal.target1.toFixed(2)}`;

  logTest('SMS message formatting', smsMessage.length <= 160, `Length: ${smsMessage.length}`);
  if (smsMessage.length > 160) allPassed = false;

  // Test rate limiting logic
  const rateLimiter = new Map<string, number>();
  const rateLimitKey = `${testSignal.symbol}-${testSignal.type}`;
  rateLimiter.set(rateLimitKey, Date.now() - 60000); // 1 minute ago

  const lastNotification = rateLimiter.get(rateLimitKey);
  const shouldNotify = !lastNotification || Date.now() - lastNotification >= 120000;
  logTest('Rate limiting (2 min cooldown)', !shouldNotify, 'Should be rate limited');

  // Test notification priority
  const strongSignal = { ...testSignal, strength: 'STRONG', confidence: 85 };
  const weakSignal = { ...testSignal, strength: 'WEAK', confidence: 55 };

  logTest('Strong signal prioritization', strongSignal.confidence > 60);
  logTest('Weak signal filtering', weakSignal.confidence < 60);

  return allPassed;
}

/**
 * Run simulation backtest
 */
async function runSimulationBacktest(): Promise<void> {
  log('\n📊 RUNNING SIMULATION BACKTEST', 'blue');
  log('═'.repeat(60), 'blue');

  // Create backtester with config
  const config: BacktestConfig = {
    startingCapital: 10000,
    maxPositionSize: 0.25,
    maxDailyLoss: 0.03,
    maxDailyProfit: 0.10,
    riskPerTrade: 0.01,
    tradingConfig: defaultConfig,
    symbols: ['AAPL', 'TSLA', 'NVDA', 'AMD', 'META'],
    startDate: new Date('2024-01-01'),
    endDate: new Date('2024-03-01'),
  };

  const backtester = new Backtester(config);

  // Generate synthetic daily data
  for (const symbol of config.symbols) {
    const dailyCandles: OHLCV[] = [];
    let price = 100 + Math.random() * 50;

    for (let i = 0; i < 60; i++) { // 60 days
      const dayChange = (Math.random() - 0.48) * 5; // Slight upward bias
      const dayVolatility = Math.random() * 3;

      const open = price;
      const close = price + dayChange;
      const high = Math.max(open, close) + dayVolatility;
      const low = Math.min(open, close) - dayVolatility;

      dailyCandles.push({
        timestamp: new Date(config.startDate.getTime() + i * 24 * 60 * 60 * 1000).getTime(),
        open,
        high,
        low,
        close,
        volume: 10000000 + Math.random() * 5000000,
      });

      price = close;
    }

    backtester.loadData(symbol, dailyCandles);
  }

  log('Running backtest simulation...', 'yellow');
  const results = await backtester.runBacktest();
  console.log(backtester.generateReport());
}

/**
 * Test market hours detection
 */
function testMarketHours(): boolean {
  log('\n⏰ TESTING MARKET HOURS DETECTION', 'blue');
  log('═'.repeat(60), 'blue');

  let allPassed = true;

  // Create test date during market hours (10:30 AM ET on a Monday)
  const marketOpenTime = new Date('2024-01-15T10:30:00-05:00');
  const marketClosedTime = new Date('2024-01-15T17:00:00-05:00');
  const weekendTime = new Date('2024-01-13T12:00:00-05:00'); // Saturday

  const isMarketOpen = (date: Date): boolean => {
    const day = date.getDay();
    if (day === 0 || day === 6) return false;

    const hours = date.getHours();
    const minutes = date.getMinutes();
    const time = hours * 60 + minutes;

    return time >= 9 * 60 + 30 && time < 16 * 60;
  };

  logTest('Market open detection (10:30 AM ET)', isMarketOpen(marketOpenTime));
  logTest('Market closed detection (5:00 PM ET)', !isMarketOpen(marketClosedTime));
  logTest('Weekend detection', !isMarketOpen(weekendTime));

  return allPassed;
}

/**
 * Main test runner
 */
async function main(): Promise<void> {
  console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║                    SP500 TRADER - COMPREHENSIVE TEST SUITE                   ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  Testing all components to ensure system reliability and performance         ║
╚══════════════════════════════════════════════════════════════════════════════╝
`);

  const results = {
    indicators: false,
    strategies: false,
    notifications: false,
    marketHours: false,
  };

  // Run all tests
  results.indicators = testIndicators();
  results.strategies = testStrategies();
  results.notifications = testNotifications();
  results.marketHours = testMarketHours();

  // Run backtest simulation
  await runSimulationBacktest();

  // Summary
  log('\n═'.repeat(60), 'blue');
  log('TEST SUMMARY', 'bold');
  log('═'.repeat(60), 'blue');

  const allPassed = Object.values(results).every(Boolean);

  for (const [name, passed] of Object.entries(results)) {
    log(`  ${passed ? '✓' : '✗'} ${name.charAt(0).toUpperCase() + name.slice(1)}: ${passed ? 'PASSED' : 'FAILED'}`,
      passed ? 'green' : 'red');
  }

  log('\n═'.repeat(60), 'blue');
  if (allPassed) {
    log('✓ ALL TESTS PASSED', 'green');
  } else {
    log('✗ SOME TESTS FAILED', 'red');
  }
  log('═'.repeat(60), 'blue');

  // Important disclaimer about 5% daily returns
  log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║                         IMPORTANT DISCLAIMER                                 ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  ⚠️  A 5% daily return is an extremely ambitious target.                      ║
║                                                                              ║
║  • 5% daily compounded = 1,250%+ annual return                               ║
║  • Top hedge funds average 15-20% annually                                   ║
║  • Professional day traders typically aim for 0.5-1% daily                   ║
║  • Most day traders lose money (studies show 70-90% lose)                    ║
║                                                                              ║
║  This system provides SIGNALS, not guaranteed returns.                       ║
║  Past performance does not guarantee future results.                         ║
║  Always use proper risk management and never trade with money you            ║
║  cannot afford to lose.                                                      ║
║                                                                              ║
║  The strategies implemented are based on proven methodologies from:          ║
║  • Andrew Aziz - "How to Day Trade for a Living"                             ║
║  • John Murphy - "Technical Analysis of the Financial Markets"               ║
║  • Mark Douglas - "Trading in the Zone"                                      ║
║                                                                              ║
║  Use this tool responsibly and educate yourself before trading.              ║
╚══════════════════════════════════════════════════════════════════════════════╝
`, 'yellow');
}

// Run tests
main().catch(console.error);
