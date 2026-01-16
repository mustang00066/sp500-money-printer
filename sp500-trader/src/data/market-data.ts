/**
 * Market Data Service
 * Handles real-time and historical data from multiple sources
 *
 * Data Sources:
 * - Polygon.io (primary - real-time WebSocket)
 * - Yahoo Finance (backup - delayed)
 * - Alpha Vantage (fundamental data)
 * - Finnhub (news and sentiment)
 */

import axios from 'axios';
import WebSocket from 'ws';
import { EventEmitter } from 'events';

export interface OHLCV {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  vwap?: number;
}

export interface Quote {
  symbol: string;
  bid: number;
  ask: number;
  bidSize: number;
  askSize: number;
  last: number;
  volume: number;
  timestamp: number;
}

export interface Trade {
  symbol: string;
  price: number;
  size: number;
  timestamp: number;
  conditions?: string[];
}

export interface MarketDataConfig {
  polygonApiKey?: string;
  alphaVantageKey?: string;
  finnhubKey?: string;
}

export class MarketDataService extends EventEmitter {
  private config: MarketDataConfig;
  private polygonWs: WebSocket | null = null;
  private subscribedSymbols: Set<string> = new Set();
  private latestQuotes: Map<string, Quote> = new Map();
  private latestTrades: Map<string, Trade> = new Map();
  private candleBuffer: Map<string, OHLCV[]> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private isConnected = false;

  constructor(config: MarketDataConfig) {
    super();
    this.config = config;
  }

  /**
   * Connect to Polygon.io WebSocket for real-time data
   */
  async connectRealtime(): Promise<void> {
    if (!this.config.polygonApiKey) {
      console.warn('No Polygon API key - using delayed data');
      return;
    }

    return new Promise((resolve, reject) => {
      const wsUrl = `wss://socket.polygon.io/stocks`;

      this.polygonWs = new WebSocket(wsUrl);

      this.polygonWs.on('open', () => {
        console.log('Connected to Polygon WebSocket');
        this.isConnected = true;
        this.reconnectAttempts = 0;

        // Authenticate
        this.polygonWs?.send(JSON.stringify({
          action: 'auth',
          params: this.config.polygonApiKey,
        }));

        resolve();
      });

      this.polygonWs.on('message', (data: WebSocket.Data) => {
        this.handlePolygonMessage(data.toString());
      });

      this.polygonWs.on('error', (error) => {
        console.error('Polygon WebSocket error:', error);
        this.emit('error', error);
      });

      this.polygonWs.on('close', () => {
        console.log('Polygon WebSocket closed');
        this.isConnected = false;
        this.handleReconnect();
      });

      setTimeout(() => {
        if (!this.isConnected) {
          reject(new Error('Connection timeout'));
        }
      }, 10000);
    });
  }

  private handlePolygonMessage(data: string): void {
    try {
      const messages = JSON.parse(data);

      for (const msg of Array.isArray(messages) ? messages : [messages]) {
        switch (msg.ev) {
          case 'status':
            if (msg.status === 'auth_success') {
              console.log('Polygon authentication successful');
              this.resubscribeAll();
            }
            break;

          case 'T': // Trade
            this.handleTrade(msg);
            break;

          case 'Q': // Quote
            this.handleQuote(msg);
            break;

          case 'A': // Aggregate (second)
            this.handleAggregate(msg);
            break;

          case 'AM': // Aggregate (minute)
            this.handleMinuteAggregate(msg);
            break;
        }
      }
    } catch (error) {
      console.error('Error parsing Polygon message:', error);
    }
  }

  private handleTrade(msg: any): void {
    const trade: Trade = {
      symbol: msg.sym,
      price: msg.p,
      size: msg.s,
      timestamp: msg.t,
      conditions: msg.c,
    };

    this.latestTrades.set(msg.sym, trade);
    this.emit('trade', trade);
  }

  private handleQuote(msg: any): void {
    const quote: Quote = {
      symbol: msg.sym,
      bid: msg.bp,
      ask: msg.ap,
      bidSize: msg.bs,
      askSize: msg.as,
      last: msg.bp, // Approximation
      volume: 0,
      timestamp: msg.t,
    };

    this.latestQuotes.set(msg.sym, quote);
    this.emit('quote', quote);
  }

  private handleAggregate(msg: any): void {
    const candle: OHLCV = {
      timestamp: msg.s, // Start timestamp
      open: msg.o,
      high: msg.h,
      low: msg.l,
      close: msg.c,
      volume: msg.v,
      vwap: msg.vw,
    };

    this.updateCandleBuffer(msg.sym, candle);
    this.emit('candle', { symbol: msg.sym, candle });
  }

  private handleMinuteAggregate(msg: any): void {
    const candle: OHLCV = {
      timestamp: msg.s,
      open: msg.o,
      high: msg.h,
      low: msg.l,
      close: msg.c,
      volume: msg.v,
      vwap: msg.vw,
    };

    this.emit('minute', { symbol: msg.sym, candle });
  }

  private updateCandleBuffer(symbol: string, candle: OHLCV): void {
    if (!this.candleBuffer.has(symbol)) {
      this.candleBuffer.set(symbol, []);
    }

    const buffer = this.candleBuffer.get(symbol)!;
    buffer.push(candle);

    // Keep last 500 candles
    if (buffer.length > 500) {
      buffer.shift();
    }
  }

  private handleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
      console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);

      setTimeout(() => {
        this.connectRealtime().catch(console.error);
      }, delay);
    } else {
      console.error('Max reconnection attempts reached');
      this.emit('disconnected');
    }
  }

  private resubscribeAll(): void {
    if (this.subscribedSymbols.size > 0 && this.polygonWs) {
      const symbols = Array.from(this.subscribedSymbols);

      // Subscribe to trades, quotes, and second aggregates
      this.polygonWs.send(JSON.stringify({
        action: 'subscribe',
        params: symbols.map(s => `T.${s}`).join(','),
      }));

      this.polygonWs.send(JSON.stringify({
        action: 'subscribe',
        params: symbols.map(s => `Q.${s}`).join(','),
      }));

      this.polygonWs.send(JSON.stringify({
        action: 'subscribe',
        params: symbols.map(s => `A.${s}`).join(','),
      }));

      this.polygonWs.send(JSON.stringify({
        action: 'subscribe',
        params: symbols.map(s => `AM.${s}`).join(','),
      }));
    }
  }

  /**
   * Subscribe to real-time data for symbols
   */
  subscribe(symbols: string[]): void {
    symbols.forEach(s => this.subscribedSymbols.add(s));

    if (this.isConnected && this.polygonWs) {
      this.polygonWs.send(JSON.stringify({
        action: 'subscribe',
        params: symbols.map(s => `T.${s},Q.${s},A.${s},AM.${s}`).join(','),
      }));
    }
  }

  /**
   * Unsubscribe from symbols
   */
  unsubscribe(symbols: string[]): void {
    symbols.forEach(s => this.subscribedSymbols.delete(s));

    if (this.isConnected && this.polygonWs) {
      this.polygonWs.send(JSON.stringify({
        action: 'unsubscribe',
        params: symbols.map(s => `T.${s},Q.${s},A.${s},AM.${s}`).join(','),
      }));
    }
  }

  /**
   * Get historical data from Polygon REST API
   */
  async getHistoricalData(
    symbol: string,
    timeframe: '1' | '5' | '15' | '30' | '60' | 'D',
    from: Date,
    to: Date
  ): Promise<OHLCV[]> {
    if (!this.config.polygonApiKey) {
      return this.getYahooHistoricalData(symbol, timeframe, from, to);
    }

    const multiplier = timeframe === 'D' ? 1 : parseInt(timeframe);
    const timespan = timeframe === 'D' ? 'day' : 'minute';

    const url = `https://api.polygon.io/v2/aggs/ticker/${symbol}/range/${multiplier}/${timespan}/${from.getTime()}/${to.getTime()}`;

    try {
      const response = await axios.get(url, {
        params: {
          apiKey: this.config.polygonApiKey,
          adjusted: true,
          sort: 'asc',
          limit: 5000,
        },
      });

      if (response.data.results) {
        return response.data.results.map((bar: any) => ({
          timestamp: bar.t,
          open: bar.o,
          high: bar.h,
          low: bar.l,
          close: bar.c,
          volume: bar.v,
          vwap: bar.vw,
        }));
      }
    } catch (error) {
      console.error(`Error fetching historical data for ${symbol}:`, error);
    }

    return [];
  }

  /**
   * Fallback to Yahoo Finance for historical data
   */
  async getYahooHistoricalData(
    symbol: string,
    timeframe: string,
    from: Date,
    to: Date
  ): Promise<OHLCV[]> {
    try {
      // Using yahoo-finance2 npm package
      const yahooFinance = require('yahoo-finance2').default;

      const interval = timeframe === 'D' ? '1d' :
                       timeframe === '60' ? '1h' :
                       timeframe === '30' ? '30m' :
                       timeframe === '15' ? '15m' :
                       timeframe === '5' ? '5m' : '1m';

      const result = await yahooFinance.chart(symbol, {
        period1: from,
        period2: to,
        interval,
      });

      if (result?.quotes) {
        return result.quotes.map((q: any) => ({
          timestamp: new Date(q.date).getTime(),
          open: q.open,
          high: q.high,
          low: q.low,
          close: q.close,
          volume: q.volume,
        }));
      }
    } catch (error) {
      console.error(`Yahoo Finance error for ${symbol}:`, error);
    }

    return [];
  }

  /**
   * Get current quote for a symbol
   */
  async getQuote(symbol: string): Promise<Quote | null> {
    // First check cache
    if (this.latestQuotes.has(symbol)) {
      return this.latestQuotes.get(symbol)!;
    }

    try {
      const yahooFinance = require('yahoo-finance2').default;
      const quote = await yahooFinance.quote(symbol);

      if (quote) {
        return {
          symbol,
          bid: quote.bid || quote.regularMarketPrice,
          ask: quote.ask || quote.regularMarketPrice,
          bidSize: quote.bidSize || 0,
          askSize: quote.askSize || 0,
          last: quote.regularMarketPrice,
          volume: quote.regularMarketVolume,
          timestamp: Date.now(),
        };
      }
    } catch (error) {
      console.error(`Error getting quote for ${symbol}:`, error);
    }

    return null;
  }

  /**
   * Get pre-market data
   */
  async getPreMarketData(symbol: string): Promise<{
    preMarketPrice: number;
    preMarketChange: number;
    preMarketChangePercent: number;
  } | null> {
    try {
      const yahooFinance = require('yahoo-finance2').default;
      const quote = await yahooFinance.quote(symbol);

      if (quote && quote.preMarketPrice) {
        return {
          preMarketPrice: quote.preMarketPrice,
          preMarketChange: quote.preMarketChange || 0,
          preMarketChangePercent: quote.preMarketChangePercent || 0,
        };
      }
    } catch (error) {
      console.error(`Error getting pre-market data for ${symbol}:`, error);
    }

    return null;
  }

  /**
   * Get VWAP data for the current day
   */
  async getDailyVWAP(symbol: string): Promise<number | null> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const candles = await this.getHistoricalData(symbol, '1', today, new Date());

    if (candles.length === 0) return null;

    let cumulativeTPV = 0;
    let cumulativeVolume = 0;

    for (const candle of candles) {
      const typicalPrice = (candle.high + candle.low + candle.close) / 3;
      cumulativeTPV += typicalPrice * candle.volume;
      cumulativeVolume += candle.volume;
    }

    return cumulativeVolume > 0 ? cumulativeTPV / cumulativeVolume : null;
  }

  /**
   * Get current price
   */
  getLatestPrice(symbol: string): number | null {
    const trade = this.latestTrades.get(symbol);
    if (trade) return trade.price;

    const quote = this.latestQuotes.get(symbol);
    if (quote) return (quote.bid + quote.ask) / 2;

    return null;
  }

  /**
   * Get buffered candles
   */
  getCandles(symbol: string): OHLCV[] {
    return this.candleBuffer.get(symbol) || [];
  }

  /**
   * Disconnect from all data sources
   */
  disconnect(): void {
    if (this.polygonWs) {
      this.polygonWs.close();
      this.polygonWs = null;
    }
    this.isConnected = false;
  }
}

// Singleton instance
let marketDataInstance: MarketDataService | null = null;

export function getMarketDataService(config?: MarketDataConfig): MarketDataService {
  if (!marketDataInstance && config) {
    marketDataInstance = new MarketDataService(config);
  }
  return marketDataInstance!;
}
