/**
 * Signal Engine
 *
 * The brain of the trading system
 * - Monitors all S&P 500 stocks in real-time
 * - Runs strategies on every tick
 * - Generates and filters signals
 * - Manages risk and position sizing
 */

import { EventEmitter } from 'events';
import { OHLCV, MarketDataService, getMarketDataService } from '../data/market-data';
import { SP500_STOCKS, HIGH_VOLATILITY_STOCKS, MOST_LIQUID_STOCKS } from '../data/sp500-list';
import {
  calculateAllIndicators,
  PivotPoints,
} from '../indicators/technical-indicators';
import {
  TradingSignal,
  StrategyContext,
  generateSignals,
  checkMarketConditions,
} from '../strategies/trading-strategies';
import { NotificationService, getNotificationService } from '../notifications/notification-service';
import { defaultConfig, TradingConfig } from '../config/trading-config';

export interface SignalEngineConfig {
  watchlist: string[];
  scanInterval: number; // ms between scans
  dataConfig: {
    polygonApiKey?: string;
    alphaVantageKey?: string;
  };
  tradingConfig: TradingConfig;
}

export interface EngineStats {
  totalSignals: number;
  buySignals: number;
  sellSignals: number;
  strongSignals: number;
  lastSignalTime: Date | null;
  symbolsMonitored: number;
  isRunning: boolean;
  marketOpen: boolean;
  uptimeSeconds: number;
}

export class SignalEngine extends EventEmitter {
  private config: SignalEngineConfig;
  private marketData: MarketDataService;
  private notificationService: NotificationService | null = null;
  private isRunning = false;
  private scanIntervalId: NodeJS.Timeout | null = null;
  private startTime: Date | null = null;

  // Market data buffers
  private candleBuffers: Map<string, OHLCV[]> = new Map();
  private previousDayData: Map<string, {
    high: number;
    low: number;
    close: number;
  }> = new Map();
  private openingPrices: Map<string, number> = new Map();

  // Stats
  private stats: EngineStats = {
    totalSignals: 0,
    buySignals: 0,
    sellSignals: 0,
    strongSignals: 0,
    lastSignalTime: null,
    symbolsMonitored: 0,
    isRunning: false,
    marketOpen: false,
    uptimeSeconds: 0,
  };

  // Active signals (avoid duplicates)
  private activeSignals: Map<string, TradingSignal> = new Map();
  private signalHistory: TradingSignal[] = [];

  constructor(config: SignalEngineConfig) {
    super();
    this.config = config;
    this.marketData = getMarketDataService(config.dataConfig);
  }

  /**
   * Initialize and start the engine
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('Engine already running');
      return;
    }

    console.log('Starting Signal Engine...');
    this.startTime = new Date();
    this.isRunning = true;
    this.stats.isRunning = true;

    try {
      // Connect to real-time data
      await this.marketData.connectRealtime();

      // Subscribe to watchlist
      this.marketData.subscribe(this.config.watchlist);
      this.stats.symbolsMonitored = this.config.watchlist.length;

      // Load historical data for each symbol
      await this.loadHistoricalData();

      // Setup event handlers
      this.setupEventHandlers();

      // Start scanning loop
      this.startScanningLoop();

      console.log(`Signal Engine started. Monitoring ${this.config.watchlist.length} stocks.`);
      this.emit('started');
    } catch (error) {
      console.error('Failed to start engine:', error);
      this.isRunning = false;
      this.stats.isRunning = false;
      throw error;
    }
  }

  /**
   * Stop the engine
   */
  stop(): void {
    if (!this.isRunning) return;

    console.log('Stopping Signal Engine...');

    if (this.scanIntervalId) {
      clearInterval(this.scanIntervalId);
      this.scanIntervalId = null;
    }

    this.marketData.disconnect();
    this.isRunning = false;
    this.stats.isRunning = false;

    console.log('Signal Engine stopped.');
    this.emit('stopped');
  }

  /**
   * Load historical data for analysis
   */
  private async loadHistoricalData(): Promise<void> {
    console.log('Loading historical data...');

    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);

    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    for (const symbol of this.config.watchlist) {
      try {
        // Get previous day data
        const dailyData = await this.marketData.getHistoricalData(
          symbol,
          'D',
          new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
          yesterday
        );

        if (dailyData.length > 0) {
          const lastDay = dailyData[dailyData.length - 1];
          this.previousDayData.set(symbol, {
            high: lastDay.high,
            low: lastDay.low,
            close: lastDay.close,
          });
        }

        // Get intraday data (1-minute candles)
        const intradayData = await this.marketData.getHistoricalData(
          symbol,
          '1',
          startOfToday,
          now
        );

        this.candleBuffers.set(symbol, intradayData);

        if (intradayData.length > 0) {
          this.openingPrices.set(symbol, intradayData[0].open);
        }

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`Failed to load data for ${symbol}:`, error);
      }
    }

    console.log('Historical data loaded.');
  }

  /**
   * Setup real-time event handlers
   */
  private setupEventHandlers(): void {
    // Handle new candles
    this.marketData.on('candle', ({ symbol, candle }: { symbol: string; candle: OHLCV }) => {
      this.updateCandleBuffer(symbol, candle);
    });

    // Handle minute aggregates
    this.marketData.on('minute', ({ symbol, candle }: { symbol: string; candle: OHLCV }) => {
      this.updateCandleBuffer(symbol, candle);
      // Analyze on every minute bar
      this.analyzeSymbol(symbol);
    });

    // Handle trades for real-time price
    this.marketData.on('trade', (trade: any) => {
      // Update latest price
    });
  }

  /**
   * Update candle buffer for a symbol
   */
  private updateCandleBuffer(symbol: string, candle: OHLCV): void {
    if (!this.candleBuffers.has(symbol)) {
      this.candleBuffers.set(symbol, []);
    }

    const buffer = this.candleBuffers.get(symbol)!;

    // Check if this is an update to the last candle or a new one
    if (buffer.length > 0) {
      const lastCandle = buffer[buffer.length - 1];
      if (lastCandle.timestamp === candle.timestamp) {
        // Update existing candle
        buffer[buffer.length - 1] = candle;
      } else {
        // New candle
        buffer.push(candle);
      }
    } else {
      buffer.push(candle);
    }

    // Keep last 500 candles
    while (buffer.length > 500) {
      buffer.shift();
    }
  }

  /**
   * Start the main scanning loop
   */
  private startScanningLoop(): void {
    // Scan immediately
    this.scanAllSymbols();

    // Then scan on interval
    this.scanIntervalId = setInterval(() => {
      this.scanAllSymbols();
    }, this.config.scanInterval);
  }

  /**
   * Scan all symbols for signals
   */
  private async scanAllSymbols(): Promise<void> {
    if (!this.isMarketOpen()) {
      this.stats.marketOpen = false;
      return;
    }

    this.stats.marketOpen = true;

    for (const symbol of this.config.watchlist) {
      try {
        await this.analyzeSymbol(symbol);
      } catch (error) {
        console.error(`Error analyzing ${symbol}:`, error);
      }
    }

    // Update uptime
    if (this.startTime) {
      this.stats.uptimeSeconds = Math.floor(
        (Date.now() - this.startTime.getTime()) / 1000
      );
    }
  }

  /**
   * Analyze a single symbol for trading signals
   */
  private async analyzeSymbol(symbol: string): Promise<void> {
    const candles = this.candleBuffers.get(symbol);
    if (!candles || candles.length < 50) return;

    const previousDay = this.previousDayData.get(symbol);
    if (!previousDay) return;

    const currentPrice = candles[candles.length - 1].close;
    const openingPrice = this.openingPrices.get(symbol) || currentPrice;

    // Calculate all indicators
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

    // Calculate pivot points
    const pivotPoints = PivotPoints(
      previousDay.high,
      previousDay.low,
      previousDay.close
    );

    // Build strategy context
    const context: StrategyContext = {
      candles,
      symbol,
      currentPrice,
      indicators,
      pivotPoints,
      previousDayHigh: previousDay.high,
      previousDayLow: previousDay.low,
      previousDayClose: previousDay.close,
      openingPrice,
      config: this.config.tradingConfig,
    };

    // Check market conditions
    const conditions = checkMarketConditions(context);

    // Generate signals
    const signals = generateSignals(context);

    // Process each signal
    for (const signal of signals) {
      await this.processSignal(signal, conditions);
    }
  }

  /**
   * Process and potentially emit a signal
   */
  private async processSignal(
    signal: TradingSignal,
    conditions: { tradeable: boolean; recommendation: string }
  ): Promise<void> {
    // Check if we already have an active signal for this symbol/direction
    const signalKey = `${signal.symbol}-${signal.type}`;
    const existingSignal = this.activeSignals.get(signalKey);

    if (existingSignal) {
      // Check if existing signal is still valid (within 5 minutes)
      const timeDiff = Date.now() - existingSignal.timestamp.getTime();
      if (timeDiff < 5 * 60 * 1000) {
        return; // Skip duplicate signal
      }
    }

    // Filter: Only process if market conditions are tradeable
    if (!conditions.tradeable && signal.strength !== 'STRONG') {
      return;
    }

    // Update stats
    this.stats.totalSignals++;
    if (signal.type === 'BUY') this.stats.buySignals++;
    else this.stats.sellSignals++;
    if (signal.strength === 'STRONG') this.stats.strongSignals++;
    this.stats.lastSignalTime = new Date();

    // Store signal
    this.activeSignals.set(signalKey, signal);
    this.signalHistory.push(signal);

    // Keep history bounded
    if (this.signalHistory.length > 1000) {
      this.signalHistory.shift();
    }

    // Emit signal event
    this.emit('signal', signal);

    // Send notifications
    if (this.notificationService) {
      await this.notificationService.sendSignalNotification(signal);
    }

    console.log(
      `[${signal.type}] ${signal.symbol} @ $${signal.entry.toFixed(2)} ` +
      `[${signal.strategy}] Confidence: ${signal.confidence.toFixed(0)}%`
    );
  }

  /**
   * Check if market is currently open
   */
  private isMarketOpen(): boolean {
    const now = new Date();
    const day = now.getDay();

    // Closed on weekends
    if (day === 0 || day === 6) return false;

    // Convert to Eastern Time
    const et = new Date(now.toLocaleString('en-US', { timeZone: 'America/New_York' }));
    const hours = et.getHours();
    const minutes = et.getMinutes();
    const time = hours * 60 + minutes;

    // Market hours: 9:30 AM - 4:00 PM ET
    const marketOpen = 9 * 60 + 30; // 9:30 AM
    const marketClose = 16 * 60; // 4:00 PM

    return time >= marketOpen && time < marketClose;
  }

  /**
   * Set notification service
   */
  setNotificationService(service: NotificationService): void {
    this.notificationService = service;
  }

  /**
   * Get current stats
   */
  getStats(): EngineStats {
    return { ...this.stats };
  }

  /**
   * Get signal history
   */
  getSignalHistory(limit: number = 50): TradingSignal[] {
    return this.signalHistory.slice(-limit);
  }

  /**
   * Get active signals
   */
  getActiveSignals(): TradingSignal[] {
    return Array.from(this.activeSignals.values());
  }

  /**
   * Add symbol to watchlist
   */
  addSymbol(symbol: string): void {
    if (!this.config.watchlist.includes(symbol)) {
      this.config.watchlist.push(symbol);
      this.marketData.subscribe([symbol]);
      this.stats.symbolsMonitored++;
    }
  }

  /**
   * Remove symbol from watchlist
   */
  removeSymbol(symbol: string): void {
    const index = this.config.watchlist.indexOf(symbol);
    if (index > -1) {
      this.config.watchlist.splice(index, 1);
      this.marketData.unsubscribe([symbol]);
      this.stats.symbolsMonitored--;
    }
  }

  /**
   * Get candles for a symbol
   */
  getCandles(symbol: string): OHLCV[] {
    return this.candleBuffers.get(symbol) || [];
  }

  /**
   * Force analyze a symbol (manual trigger)
   */
  async forceAnalyze(symbol: string): Promise<TradingSignal[]> {
    const candles = this.candleBuffers.get(symbol);
    if (!candles || candles.length < 50) return [];

    const previousDay = this.previousDayData.get(symbol);
    if (!previousDay) return [];

    const currentPrice = candles[candles.length - 1].close;
    const openingPrice = this.openingPrices.get(symbol) || currentPrice;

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

    const pivotPoints = PivotPoints(
      previousDay.high,
      previousDay.low,
      previousDay.close
    );

    const context: StrategyContext = {
      candles,
      symbol,
      currentPrice,
      indicators,
      pivotPoints,
      previousDayHigh: previousDay.high,
      previousDayLow: previousDay.low,
      previousDayClose: previousDay.close,
      openingPrice,
      config: this.config.tradingConfig,
    };

    return generateSignals(context);
  }
}

// Factory function
export function createSignalEngine(config: SignalEngineConfig): SignalEngine {
  return new SignalEngine(config);
}
