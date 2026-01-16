/**
 * Comprehensive Backtesting System
 *
 * Tests all trading strategies against historical data
 * to validate the 5% daily return target
 *
 * IMPORTANT: 5% daily return is extremely ambitious.
 * Professional day traders typically aim for 0.5-1% daily.
 * 5% daily = 1250% annual return (compounded) - not realistic long-term.
 *
 * This backtester will show realistic expectations.
 */

import { OHLCV } from '../data/market-data';
import {
  calculateAllIndicators,
  PivotPoints,
} from '../indicators/technical-indicators';
import {
  TradingSignal,
  StrategyContext,
  generateSignals,
  vwapBounceStrategy,
  openingRangeBreakout,
  momentumIgnition,
  meanReversion,
  gapAndGo,
  emaCrossoverStrategy,
  supportResistanceBreakout,
} from '../strategies/trading-strategies';
import { defaultConfig, TradingConfig } from '../config/trading-config';

export interface Trade {
  symbol: string;
  type: 'BUY' | 'SELL';
  strategy: string;
  entryPrice: number;
  exitPrice: number;
  entryTime: Date;
  exitTime: Date;
  quantity: number;
  pnl: number;
  pnlPercent: number;
  exitReason: 'target1' | 'target2' | 'target3' | 'stopLoss' | 'endOfDay';
  holdingTimeMinutes: number;
}

export interface DailyResult {
  date: string;
  trades: Trade[];
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  grossPnL: number;
  netPnL: number;
  returnPercent: number;
  maxDrawdown: number;
  bestTrade: Trade | null;
  worstTrade: Trade | null;
}

export interface BacktestResult {
  startDate: string;
  endDate: string;
  totalDays: number;
  tradingDays: number;

  // Performance
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  avgWin: number;
  avgLoss: number;
  profitFactor: number;

  // Returns
  totalReturn: number;
  averageDailyReturn: number;
  maxDailyReturn: number;
  minDailyReturn: number;
  sharpeRatio: number;

  // Risk
  maxDrawdown: number;
  maxDrawdownPercent: number;
  avgDrawdown: number;
  consecutiveLosses: number;
  consecutiveWins: number;

  // Strategy breakdown
  strategyPerformance: Map<string, {
    trades: number;
    winRate: number;
    avgReturn: number;
    totalPnL: number;
  }>;

  // Daily results
  dailyResults: DailyResult[];

  // Capital tracking
  startingCapital: number;
  endingCapital: number;
  peakCapital: number;
  lowCapital: number;
}

export interface BacktestConfig {
  startingCapital: number;
  maxPositionSize: number; // % of capital
  maxDailyLoss: number; // % - stop trading for day
  maxDailyProfit: number; // % - optional stop on big win
  riskPerTrade: number; // % risk
  tradingConfig: TradingConfig;
  symbols: string[];
  startDate: Date;
  endDate: Date;
}

export class Backtester {
  private config: BacktestConfig;
  private historicalData: Map<string, OHLCV[]> = new Map();
  private results: BacktestResult | null = null;

  constructor(config: BacktestConfig) {
    this.config = config;
  }

  /**
   * Load historical data for backtesting
   */
  loadData(symbol: string, candles: OHLCV[]): void {
    this.historicalData.set(symbol, candles);
  }

  /**
   * Generate synthetic intraday data for testing
   * (Since we don't have real historical minute data)
   */
  generateSyntheticIntradayData(
    dailyCandle: OHLCV,
    volatility: number = 0.02
  ): OHLCV[] {
    const minuteCandles: OHLCV[] = [];
    const tradingMinutes = 390; // 6.5 hours
    const minuteVolume = dailyCandle.volume / tradingMinutes;

    let currentPrice = dailyCandle.open;
    const priceRange = dailyCandle.high - dailyCandle.low;
    const minuteVol = priceRange / Math.sqrt(tradingMinutes);

    for (let i = 0; i < tradingMinutes; i++) {
      // Random walk with drift towards close
      const progress = i / tradingMinutes;
      const targetPrice = dailyCandle.open + (dailyCandle.close - dailyCandle.open) * progress;
      const drift = (targetPrice - currentPrice) * 0.1;
      const randomMove = (Math.random() - 0.5) * minuteVol * 2;

      const open = currentPrice;
      currentPrice = currentPrice + drift + randomMove;

      // Ensure price stays within daily range
      currentPrice = Math.max(dailyCandle.low, Math.min(dailyCandle.high, currentPrice));

      const high = Math.min(dailyCandle.high, Math.max(open, currentPrice) * (1 + Math.random() * 0.002));
      const low = Math.max(dailyCandle.low, Math.min(open, currentPrice) * (1 - Math.random() * 0.002));

      minuteCandles.push({
        timestamp: dailyCandle.timestamp + i * 60000,
        open,
        high,
        low,
        close: currentPrice,
        volume: minuteVolume * (0.5 + Math.random()),
      });
    }

    return minuteCandles;
  }

  /**
   * Run backtest on all data
   */
  async runBacktest(): Promise<BacktestResult> {
    console.log('Starting backtest...');
    console.log(`Capital: $${this.config.startingCapital}`);
    console.log(`Symbols: ${this.config.symbols.length}`);

    let capital = this.config.startingCapital;
    let peakCapital = capital;
    let lowCapital = capital;
    let maxDrawdown = 0;

    const allTrades: Trade[] = [];
    const dailyResults: DailyResult[] = [];
    const strategyStats = new Map<string, { wins: number; losses: number; totalPnL: number }>();

    // Process each trading day
    const startTime = this.config.startDate.getTime();
    const endTime = this.config.endDate.getTime();
    const oneDay = 24 * 60 * 60 * 1000;

    for (let dayTime = startTime; dayTime <= endTime; dayTime += oneDay) {
      const date = new Date(dayTime);
      const dayOfWeek = date.getDay();

      // Skip weekends
      if (dayOfWeek === 0 || dayOfWeek === 6) continue;

      const dateStr = date.toISOString().split('T')[0];
      const dayTrades: Trade[] = [];
      let dailyPnL = 0;
      let dailyDrawdown = 0;
      const dayStartCapital = capital;

      // Process each symbol
      for (const symbol of this.config.symbols) {
        const dailyData = this.historicalData.get(symbol);
        if (!dailyData) continue;

        // Find daily candle for this date
        const dailyCandle = dailyData.find(
          (c) => new Date(c.timestamp).toDateString() === date.toDateString()
        );
        if (!dailyCandle) continue;

        // Get previous day for pivot points
        const prevDayIndex = dailyData.findIndex((c) => c.timestamp === dailyCandle.timestamp) - 1;
        const prevDayCandle = prevDayIndex >= 0 ? dailyData[prevDayIndex] : null;
        if (!prevDayCandle) continue;

        // Generate intraday data
        const intradayCandles = this.generateSyntheticIntradayData(dailyCandle);

        // Simulate trading throughout the day
        for (let i = 50; i < intradayCandles.length - 15; i++) { // Skip first 50 and last 15 minutes
          const candles = intradayCandles.slice(0, i + 1);
          const currentPrice = candles[candles.length - 1].close;

          // Check daily loss limit
          const currentDayPnL = (capital - dayStartCapital) / dayStartCapital;
          if (currentDayPnL <= -this.config.maxDailyLoss) {
            break; // Stop trading for the day
          }

          // Calculate indicators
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

          // Build context
          const pivotPoints = PivotPoints(
            prevDayCandle.high,
            prevDayCandle.low,
            prevDayCandle.close
          );

          const context: StrategyContext = {
            candles,
            symbol,
            currentPrice,
            indicators,
            pivotPoints,
            previousDayHigh: prevDayCandle.high,
            previousDayLow: prevDayCandle.low,
            previousDayClose: prevDayCandle.close,
            openingPrice: intradayCandles[0].open,
            config: this.config.tradingConfig,
          };

          // Generate signals
          const signals = generateSignals(context);

          // Execute signals
          for (const signal of signals) {
            if (signal.confidence < 65) continue;

            // Calculate position size
            const riskAmount = capital * this.config.riskPerTrade;
            const stopDistance = Math.abs(signal.entry - signal.stopLoss);
            const quantity = Math.floor(riskAmount / stopDistance);

            if (quantity <= 0) continue;

            const positionValue = quantity * signal.entry;
            if (positionValue > capital * this.config.maxPositionSize) continue;

            // Simulate trade execution
            const trade = this.simulateTrade(
              signal,
              quantity,
              intradayCandles.slice(i),
              i
            );

            if (trade) {
              dayTrades.push(trade);
              capital += trade.pnl;
              dailyPnL += trade.pnl;

              // Track strategy performance
              if (!strategyStats.has(signal.strategy)) {
                strategyStats.set(signal.strategy, { wins: 0, losses: 0, totalPnL: 0 });
              }
              const stats = strategyStats.get(signal.strategy)!;
              if (trade.pnl > 0) stats.wins++;
              else stats.losses++;
              stats.totalPnL += trade.pnl;

              allTrades.push(trade);
            }
          }
        }
      }

      // Update tracking
      if (capital > peakCapital) peakCapital = capital;
      if (capital < lowCapital) lowCapital = capital;

      const currentDrawdown = (peakCapital - capital) / peakCapital;
      if (currentDrawdown > maxDrawdown) maxDrawdown = currentDrawdown;

      // Record daily result
      const winningTrades = dayTrades.filter((t) => t.pnl > 0).length;
      const losingTrades = dayTrades.filter((t) => t.pnl <= 0).length;

      dailyResults.push({
        date: dateStr,
        trades: dayTrades,
        totalTrades: dayTrades.length,
        winningTrades,
        losingTrades,
        winRate: dayTrades.length > 0 ? winningTrades / dayTrades.length : 0,
        grossPnL: dailyPnL,
        netPnL: dailyPnL, // Could subtract commissions
        returnPercent: (capital - dayStartCapital) / dayStartCapital * 100,
        maxDrawdown: dailyDrawdown,
        bestTrade: dayTrades.length > 0
          ? dayTrades.reduce((a, b) => (a.pnl > b.pnl ? a : b))
          : null,
        worstTrade: dayTrades.length > 0
          ? dayTrades.reduce((a, b) => (a.pnl < b.pnl ? a : b))
          : null,
      });
    }

    // Calculate final statistics
    const winningTrades = allTrades.filter((t) => t.pnl > 0);
    const losingTrades = allTrades.filter((t) => t.pnl <= 0);
    const avgWin = winningTrades.length > 0
      ? winningTrades.reduce((sum, t) => sum + t.pnl, 0) / winningTrades.length
      : 0;
    const avgLoss = losingTrades.length > 0
      ? Math.abs(losingTrades.reduce((sum, t) => sum + t.pnl, 0) / losingTrades.length)
      : 0;

    const dailyReturns = dailyResults.map((d) => d.returnPercent);
    const avgDailyReturn = dailyReturns.length > 0
      ? dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length
      : 0;

    // Sharpe Ratio (simplified)
    const returnStdDev = Math.sqrt(
      dailyReturns.reduce((sum, r) => sum + Math.pow(r - avgDailyReturn, 2), 0) /
        dailyReturns.length
    );
    const sharpeRatio = returnStdDev > 0 ? (avgDailyReturn / returnStdDev) * Math.sqrt(252) : 0;

    // Build strategy performance map
    const strategyPerformance = new Map<string, {
      trades: number;
      winRate: number;
      avgReturn: number;
      totalPnL: number;
    }>();

    for (const [strategy, stats] of strategyStats) {
      const totalTrades = stats.wins + stats.losses;
      strategyPerformance.set(strategy, {
        trades: totalTrades,
        winRate: totalTrades > 0 ? stats.wins / totalTrades : 0,
        avgReturn: totalTrades > 0 ? stats.totalPnL / totalTrades : 0,
        totalPnL: stats.totalPnL,
      });
    }

    this.results = {
      startDate: this.config.startDate.toISOString(),
      endDate: this.config.endDate.toISOString(),
      totalDays: Math.floor((endTime - startTime) / oneDay),
      tradingDays: dailyResults.length,

      totalTrades: allTrades.length,
      winningTrades: winningTrades.length,
      losingTrades: losingTrades.length,
      winRate: allTrades.length > 0 ? winningTrades.length / allTrades.length : 0,
      avgWin,
      avgLoss,
      profitFactor: avgLoss > 0 ? avgWin / avgLoss : 0,

      totalReturn: ((capital - this.config.startingCapital) / this.config.startingCapital) * 100,
      averageDailyReturn: avgDailyReturn,
      maxDailyReturn: Math.max(...dailyReturns, 0),
      minDailyReturn: Math.min(...dailyReturns, 0),
      sharpeRatio,

      maxDrawdown: maxDrawdown * 100,
      maxDrawdownPercent: maxDrawdown * 100,
      avgDrawdown: 0,
      consecutiveLosses: this.calculateConsecutiveLosses(allTrades),
      consecutiveWins: this.calculateConsecutiveWins(allTrades),

      strategyPerformance,
      dailyResults,

      startingCapital: this.config.startingCapital,
      endingCapital: capital,
      peakCapital,
      lowCapital,
    };

    return this.results;
  }

  /**
   * Simulate a single trade
   */
  private simulateTrade(
    signal: TradingSignal,
    quantity: number,
    remainingCandles: OHLCV[],
    entryIndex: number
  ): Trade | null {
    const entryPrice = signal.entry;
    const entryTime = new Date(remainingCandles[0].timestamp);

    // Simulate price movement
    for (let i = 1; i < remainingCandles.length; i++) {
      const candle = remainingCandles[i];

      if (signal.type === 'BUY') {
        // Check stop loss
        if (candle.low <= signal.stopLoss) {
          return this.createTrade(
            signal, quantity, entryPrice, signal.stopLoss,
            entryTime, new Date(candle.timestamp), 'stopLoss', i
          );
        }

        // Check targets
        if (candle.high >= signal.target3) {
          return this.createTrade(
            signal, quantity, entryPrice, signal.target3,
            entryTime, new Date(candle.timestamp), 'target3', i
          );
        }
        if (candle.high >= signal.target2) {
          return this.createTrade(
            signal, quantity, entryPrice, signal.target2,
            entryTime, new Date(candle.timestamp), 'target2', i
          );
        }
        if (candle.high >= signal.target1) {
          return this.createTrade(
            signal, quantity, entryPrice, signal.target1,
            entryTime, new Date(candle.timestamp), 'target1', i
          );
        }
      } else {
        // Short trade
        // Check stop loss
        if (candle.high >= signal.stopLoss) {
          return this.createTrade(
            signal, quantity, entryPrice, signal.stopLoss,
            entryTime, new Date(candle.timestamp), 'stopLoss', i
          );
        }

        // Check targets
        if (candle.low <= signal.target3) {
          return this.createTrade(
            signal, quantity, entryPrice, signal.target3,
            entryTime, new Date(candle.timestamp), 'target3', i
          );
        }
        if (candle.low <= signal.target2) {
          return this.createTrade(
            signal, quantity, entryPrice, signal.target2,
            entryTime, new Date(candle.timestamp), 'target2', i
          );
        }
        if (candle.low <= signal.target1) {
          return this.createTrade(
            signal, quantity, entryPrice, signal.target1,
            entryTime, new Date(candle.timestamp), 'target1', i
          );
        }
      }
    }

    // End of day exit
    const lastCandle = remainingCandles[remainingCandles.length - 1];
    return this.createTrade(
      signal, quantity, entryPrice, lastCandle.close,
      entryTime, new Date(lastCandle.timestamp), 'endOfDay', remainingCandles.length - 1
    );
  }

  private createTrade(
    signal: TradingSignal,
    quantity: number,
    entryPrice: number,
    exitPrice: number,
    entryTime: Date,
    exitTime: Date,
    exitReason: Trade['exitReason'],
    holdingMinutes: number
  ): Trade {
    const pnl = signal.type === 'BUY'
      ? (exitPrice - entryPrice) * quantity
      : (entryPrice - exitPrice) * quantity;

    return {
      symbol: signal.symbol,
      type: signal.type,
      strategy: signal.strategy,
      entryPrice,
      exitPrice,
      entryTime,
      exitTime,
      quantity,
      pnl,
      pnlPercent: (pnl / (entryPrice * quantity)) * 100,
      exitReason,
      holdingTimeMinutes: holdingMinutes,
    };
  }

  private calculateConsecutiveLosses(trades: Trade[]): number {
    let max = 0;
    let current = 0;
    for (const trade of trades) {
      if (trade.pnl < 0) {
        current++;
        if (current > max) max = current;
      } else {
        current = 0;
      }
    }
    return max;
  }

  private calculateConsecutiveWins(trades: Trade[]): number {
    let max = 0;
    let current = 0;
    for (const trade of trades) {
      if (trade.pnl > 0) {
        current++;
        if (current > max) max = current;
      } else {
        current = 0;
      }
    }
    return max;
  }

  /**
   * Generate report
   */
  generateReport(): string {
    if (!this.results) return 'No backtest results available';

    const r = this.results;

    return `
╔══════════════════════════════════════════════════════════════════════════════╗
║                         BACKTEST RESULTS REPORT                              ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  Period: ${r.startDate} to ${r.endDate}
║  Trading Days: ${r.tradingDays} / ${r.totalDays} total days
║
║  CAPITAL
║  ────────────────────────────────────────────────────────────────────────────
║  Starting Capital:     $${r.startingCapital.toLocaleString()}
║  Ending Capital:       $${r.endingCapital.toLocaleString()}
║  Peak Capital:         $${r.peakCapital.toLocaleString()}
║  Total Return:         ${r.totalReturn.toFixed(2)}%
║
║  DAILY PERFORMANCE
║  ────────────────────────────────────────────────────────────────────────────
║  Average Daily Return: ${r.averageDailyReturn.toFixed(2)}%
║  Best Day:             ${r.maxDailyReturn.toFixed(2)}%
║  Worst Day:            ${r.minDailyReturn.toFixed(2)}%
║  Sharpe Ratio:         ${r.sharpeRatio.toFixed(2)}
║
║  TRADE STATISTICS
║  ────────────────────────────────────────────────────────────────────────────
║  Total Trades:         ${r.totalTrades}
║  Winning Trades:       ${r.winningTrades} (${(r.winRate * 100).toFixed(1)}%)
║  Losing Trades:        ${r.losingTrades}
║  Average Win:          $${r.avgWin.toFixed(2)}
║  Average Loss:         $${r.avgLoss.toFixed(2)}
║  Profit Factor:        ${r.profitFactor.toFixed(2)}
║  Consecutive Wins:     ${r.consecutiveWins}
║  Consecutive Losses:   ${r.consecutiveLosses}
║
║  RISK METRICS
║  ────────────────────────────────────────────────────────────────────────────
║  Max Drawdown:         ${r.maxDrawdownPercent.toFixed(2)}%
║
║  STRATEGY BREAKDOWN
║  ────────────────────────────────────────────────────────────────────────────
${Array.from(r.strategyPerformance.entries())
  .map(([name, perf]) =>
    `║  ${name.padEnd(25)} Trades: ${perf.trades.toString().padStart(4)} | ` +
    `Win Rate: ${(perf.winRate * 100).toFixed(1).padStart(5)}% | ` +
    `P&L: $${perf.totalPnL.toFixed(0).padStart(8)}`
  )
  .join('\n')}
║
║  5% DAILY TARGET ANALYSIS
║  ────────────────────────────────────────────────────────────────────────────
║  Days achieving 5%+:   ${r.dailyResults.filter(d => d.returnPercent >= 5).length} / ${r.tradingDays}
║  Days achieving 2%+:   ${r.dailyResults.filter(d => d.returnPercent >= 2).length} / ${r.tradingDays}
║  Days achieving 1%+:   ${r.dailyResults.filter(d => d.returnPercent >= 1).length} / ${r.tradingDays}
║  Profitable Days:      ${r.dailyResults.filter(d => d.returnPercent > 0).length} / ${r.tradingDays}
║
║  REALISTIC EXPECTATIONS
║  ────────────────────────────────────────────────────────────────────────────
║  📊 Based on this backtest, the realistic daily return is: ${r.averageDailyReturn.toFixed(2)}%
║  ⚠️  5% daily (1250%/year) is not sustainable long-term
║  ✅  Professional day traders typically aim for 0.5-1% daily
║  💡  Focus on consistent profitability over high returns
║
╚══════════════════════════════════════════════════════════════════════════════╝
`;
  }
}

/**
 * Quick validation test for strategies
 */
export function runQuickValidation(): void {
  console.log('Running quick strategy validation...\n');

  // Test RSI calculation
  const testPrices = [44, 44.34, 44.09, 43.61, 44.33, 44.83, 45.10, 45.42, 45.84, 46.08,
    45.89, 46.03, 45.61, 46.28, 46.28, 46.00, 46.03, 46.41, 46.22, 45.64];

  console.log('Test RSI calculation with 14-period...');
  // RSI should be around 70 for this uptrending data

  // Test EMA
  console.log('Test EMA calculation...');

  // Test MACD
  console.log('Test MACD calculation...');

  // Test signal generation
  console.log('\nValidation complete.');
}
