/**
 * Market Data Service - Fetches stock data directly in the app
 * Uses Polygon.io API for real-time and historical data
 */

const POLYGON_API_KEY = 'IR5f_bcxsfiTHrbz1JitSl7apY8I4NJ0';
const BASE_URL = 'https://api.polygon.io';

export interface Candle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Quote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
}

// Top S&P 500 stocks to monitor
export const WATCHLIST_STOCKS = [
  'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'META', 'TSLA', 'BRK.B',
  'UNH', 'JNJ', 'V', 'XOM', 'JPM', 'WMT', 'MA', 'PG', 'HD', 'CVX',
  'MRK', 'LLY', 'ABBV', 'PEP', 'KO', 'COST', 'AVGO', 'TMO', 'MCD',
  'CSCO', 'ACN', 'ABT', 'DHR', 'WFC', 'NEE', 'LIN', 'ADBE', 'CRM',
  'AMD', 'NFLX', 'TXN', 'PM', 'RTX', 'BMY', 'UPS', 'QCOM', 'HON'
];

/**
 * Check if market is currently open (EST timezone)
 */
export function isMarketOpen(): boolean {
  const now = new Date();
  const estOffset = -5 * 60; // EST offset in minutes
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
  const est = new Date(utc + (estOffset * 60000));

  const day = est.getDay();
  const hour = est.getHours();
  const minute = est.getMinutes();
  const time = hour * 60 + minute;

  // Market hours: Mon-Fri, 9:30 AM - 4:00 PM EST
  const marketOpen = 9 * 60 + 30;  // 9:30 AM
  const marketClose = 16 * 60;      // 4:00 PM

  return day >= 1 && day <= 5 && time >= marketOpen && time < marketClose;
}

/**
 * Get previous trading day date string (YYYY-MM-DD)
 */
function getPreviousTradingDay(): string {
  const now = new Date();
  let date = new Date(now);

  // Go back one day
  date.setDate(date.getDate() - 1);

  // Skip weekends
  while (date.getDay() === 0 || date.getDay() === 6) {
    date.setDate(date.getDate() - 1);
  }

  return date.toISOString().split('T')[0];
}

/**
 * Get date from N days ago (YYYY-MM-DD)
 */
function getDateDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split('T')[0];
}

/**
 * Fetch current quote for a symbol
 */
export async function getQuote(symbol: string): Promise<Quote | null> {
  try {
    // Get previous day's aggregates
    const prevDate = getPreviousTradingDay();
    const url = `${BASE_URL}/v2/aggs/ticker/${symbol}/range/1/day/${prevDate}/${prevDate}?apiKey=${POLYGON_API_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.results && data.results.length > 0) {
      const bar = data.results[0];
      const prevClose = bar.o; // Use open as proxy for prev close
      const change = bar.c - prevClose;

      return {
        symbol,
        price: bar.c,
        change,
        changePercent: (change / prevClose) * 100,
        volume: bar.v,
        high: bar.h,
        low: bar.l,
        open: bar.o,
        previousClose: prevClose,
      };
    }
    return null;
  } catch (error) {
    console.error(`Error fetching quote for ${symbol}:`, error);
    return null;
  }
}

/**
 * Fetch historical candles for a symbol
 */
export async function getCandles(
  symbol: string,
  timespan: 'minute' | 'hour' | 'day' = 'minute',
  multiplier: number = 1,
  days: number = 5
): Promise<Candle[]> {
  try {
    const from = getDateDaysAgo(days);
    const to = getDateDaysAgo(0);

    const url = `${BASE_URL}/v2/aggs/ticker/${symbol}/range/${multiplier}/${timespan}/${from}/${to}?adjusted=true&sort=asc&limit=5000&apiKey=${POLYGON_API_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.results && data.results.length > 0) {
      return data.results.map((bar: any) => ({
        timestamp: bar.t,
        open: bar.o,
        high: bar.h,
        low: bar.l,
        close: bar.c,
        volume: bar.v,
      }));
    }
    return [];
  } catch (error) {
    console.error(`Error fetching candles for ${symbol}:`, error);
    return [];
  }
}

/**
 * Fetch quotes for multiple symbols
 */
export async function getMultipleQuotes(symbols: string[]): Promise<Map<string, Quote>> {
  const quotes = new Map<string, Quote>();

  // Fetch in parallel but limit concurrency
  const batchSize = 5;
  for (let i = 0; i < symbols.length; i += batchSize) {
    const batch = symbols.slice(i, i + batchSize);
    const results = await Promise.all(batch.map(getQuote));

    results.forEach((quote, index) => {
      if (quote) {
        quotes.set(batch[index], quote);
      }
    });

    // Small delay between batches to avoid rate limiting
    if (i + batchSize < symbols.length) {
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }

  return quotes;
}

/**
 * Get snapshot of all stocks (uses Polygon's snapshot endpoint)
 */
export async function getMarketSnapshot(): Promise<Quote[]> {
  try {
    const url = `${BASE_URL}/v2/snapshot/locale/us/markets/stocks/tickers?apiKey=${POLYGON_API_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.tickers) {
      return data.tickers
        .filter((t: any) => WATCHLIST_STOCKS.includes(t.ticker))
        .map((t: any) => ({
          symbol: t.ticker,
          price: t.day?.c || t.prevDay?.c || 0,
          change: t.todaysChange || 0,
          changePercent: t.todaysChangePerc || 0,
          volume: t.day?.v || 0,
          high: t.day?.h || 0,
          low: t.day?.l || 0,
          open: t.day?.o || 0,
          previousClose: t.prevDay?.c || 0,
        }));
    }
    return [];
  } catch (error) {
    console.error('Error fetching market snapshot:', error);
    return [];
  }
}
