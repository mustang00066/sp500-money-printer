/**
 * SP500 Day Trader Server
 *
 * Main entry point for the trading signal system
 * - REST API for frontend clients
 * - WebSocket for real-time updates
 * - Signal engine management
 */

import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';

import { createSignalEngine, SignalEngine } from './signals/signal-engine';
import { getNotificationService, NotificationService } from './notifications/notification-service';
import { SP500_STOCKS, HIGH_VOLATILITY_STOCKS, MOST_LIQUID_STOCKS, getAllSymbols } from './data/sp500-list';
import { defaultConfig } from './config/trading-config';
import { TradingSignal } from './strategies/trading-strategies';

// Load environment variables
dotenv.config();

const app = express();
const httpServer = createServer(app);

// Socket.IO for real-time updates
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(cors());
app.use(express.json());

// Initialize services
let signalEngine: SignalEngine;
let notificationService: NotificationService;

// ==================== API Routes ====================

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    engine: signalEngine ? signalEngine.getStats() : null,
  });
});

// Get engine stats
app.get('/api/stats', (req, res) => {
  if (!signalEngine) {
    return res.status(503).json({ error: 'Engine not running' });
  }
  res.json(signalEngine.getStats());
});

// Get all S&P 500 stocks
app.get('/api/stocks', (req, res) => {
  const { sector, liquid, volatile } = req.query;

  let stocks = SP500_STOCKS;

  if (sector) {
    stocks = stocks.filter(s => s.sector === sector);
  }

  if (liquid === 'true') {
    stocks = stocks.filter(s => MOST_LIQUID_STOCKS.includes(s.symbol));
  }

  if (volatile === 'true') {
    stocks = stocks.filter(s => HIGH_VOLATILITY_STOCKS.includes(s.symbol));
  }

  res.json(stocks);
});

// Get watchlist
app.get('/api/watchlist', (req, res) => {
  if (!signalEngine) {
    return res.json([]);
  }
  // Return current watchlist from engine config
  res.json(HIGH_VOLATILITY_STOCKS);
});

// Add to watchlist
app.post('/api/watchlist', (req, res) => {
  const { symbol } = req.body;

  if (!symbol) {
    return res.status(400).json({ error: 'Symbol required' });
  }

  if (signalEngine) {
    signalEngine.addSymbol(symbol.toUpperCase());
  }

  res.json({ success: true, symbol: symbol.toUpperCase() });
});

// Remove from watchlist
app.delete('/api/watchlist/:symbol', (req, res) => {
  const { symbol } = req.params;

  if (signalEngine) {
    signalEngine.removeSymbol(symbol.toUpperCase());
  }

  res.json({ success: true });
});

// Get signal history
app.get('/api/signals', (req, res) => {
  if (!signalEngine) {
    return res.json([]);
  }

  const limit = parseInt(req.query.limit as string) || 50;
  const signals = signalEngine.getSignalHistory(limit);

  res.json(signals);
});

// Get active signals
app.get('/api/signals/active', (req, res) => {
  if (!signalEngine) {
    return res.json([]);
  }

  res.json(signalEngine.getActiveSignals());
});

// Force analyze a symbol
app.post('/api/analyze/:symbol', async (req, res) => {
  const { symbol } = req.params;

  if (!signalEngine) {
    return res.status(503).json({ error: 'Engine not running' });
  }

  try {
    const signals = await signalEngine.forceAnalyze(symbol.toUpperCase());
    res.json(signals);
  } catch (error) {
    res.status(500).json({ error: 'Analysis failed' });
  }
});

// Get candles for a symbol
app.get('/api/candles/:symbol', (req, res) => {
  const { symbol } = req.params;

  if (!signalEngine) {
    return res.status(503).json({ error: 'Engine not running' });
  }

  const candles = signalEngine.getCandles(symbol.toUpperCase());
  res.json(candles);
});

// Get trading configuration
app.get('/api/config', (req, res) => {
  res.json(defaultConfig);
});

// Update notification settings
app.post('/api/notifications/settings', (req, res) => {
  const settings = req.body;

  if (notificationService) {
    notificationService.updateConfig(settings);
  }

  res.json({ success: true });
});

// Register push subscription
app.post('/api/notifications/subscribe', (req, res) => {
  const { userId, subscription } = req.body;

  if (!userId || !subscription) {
    return res.status(400).json({ error: 'userId and subscription required' });
  }

  if (notificationService) {
    notificationService.registerPushSubscription(userId, subscription);
  }

  res.json({ success: true });
});

// Send test notification
app.post('/api/notifications/test', async (req, res) => {
  if (!notificationService) {
    return res.status(503).json({ error: 'Notification service not available' });
  }

  try {
    await notificationService.sendTestNotification();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Test notification failed' });
  }
});

// Start engine
app.post('/api/engine/start', async (req, res) => {
  if (signalEngine && signalEngine.getStats().isRunning) {
    return res.json({ message: 'Engine already running' });
  }

  try {
    await signalEngine.start();
    res.json({ success: true, stats: signalEngine.getStats() });
  } catch (error) {
    res.status(500).json({ error: 'Failed to start engine' });
  }
});

// Stop engine
app.post('/api/engine/stop', (req, res) => {
  if (signalEngine) {
    signalEngine.stop();
  }
  res.json({ success: true });
});

// ==================== Socket.IO Events ====================

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Send current stats on connect
  if (signalEngine) {
    socket.emit('stats', signalEngine.getStats());
    socket.emit('activeSignals', signalEngine.getActiveSignals());
  }

  // Subscribe to specific symbols
  socket.on('subscribe', (symbols: string[]) => {
    symbols.forEach((symbol) => {
      socket.join(`symbol:${symbol}`);
    });
  });

  // Unsubscribe from symbols
  socket.on('unsubscribe', (symbols: string[]) => {
    symbols.forEach((symbol) => {
      socket.leave(`symbol:${symbol}`);
    });
  });

  // Request analysis
  socket.on('analyze', async (symbol: string) => {
    if (signalEngine) {
      const signals = await signalEngine.forceAnalyze(symbol);
      socket.emit('analysisResult', { symbol, signals });
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// ==================== Initialize and Start ====================

async function initialize() {
  console.log('Initializing SP500 Day Trader...');

  // Initialize notification service
  notificationService = getNotificationService({
    twilioAccountSid: process.env.TWILIO_ACCOUNT_SID,
    twilioAuthToken: process.env.TWILIO_AUTH_TOKEN,
    twilioPhoneNumber: process.env.TWILIO_PHONE_NUMBER,
    userPhoneNumber: process.env.USER_PHONE_NUMBER,
    smtpHost: process.env.SMTP_HOST,
    smtpPort: parseInt(process.env.SMTP_PORT || '587'),
    smtpUser: process.env.SMTP_USER,
    smtpPass: process.env.SMTP_PASS,
    notificationEmail: process.env.NOTIFICATION_EMAIL,
    vapidPublicKey: process.env.VAPID_PUBLIC_KEY,
    vapidPrivateKey: process.env.VAPID_PRIVATE_KEY,
    vapidEmail: process.env.VAPID_EMAIL,
    enableSms: !!process.env.TWILIO_ACCOUNT_SID,
    enableEmail: !!process.env.SMTP_HOST,
    enablePush: !!process.env.VAPID_PUBLIC_KEY,
    enableSound: true,
    minSignalStrength: 'MODERATE',
    minConfidence: 60,
  });

  // Initialize signal engine with high-volatility stocks for day trading
  signalEngine = createSignalEngine({
    watchlist: HIGH_VOLATILITY_STOCKS,
    scanInterval: 5000, // Scan every 5 seconds
    dataConfig: {
      polygonApiKey: process.env.POLYGON_API_KEY,
      alphaVantageKey: process.env.ALPHA_VANTAGE_KEY,
    },
    tradingConfig: defaultConfig,
  });

  // Connect notification service
  signalEngine.setNotificationService(notificationService);

  // Forward signals to Socket.IO
  signalEngine.on('signal', (signal: TradingSignal) => {
    io.emit('signal', signal);
    io.to(`symbol:${signal.symbol}`).emit('symbolSignal', signal);
  });

  // Forward stats updates
  setInterval(() => {
    if (signalEngine) {
      io.emit('stats', signalEngine.getStats());
    }
  }, 5000);

  // Start the engine
  try {
    await signalEngine.start();
  } catch (error) {
    console.error('Failed to start signal engine:', error);
    console.log('Engine will start in demo mode without live data');
  }

  // Start HTTP server
  const PORT = process.env.PORT || 3000;
  httpServer.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════════════╗
║          AUSTIN & DAVE'S MONEY PRINTER                        ║
║              Real-time Signal Engine                          ║
╠═══════════════════════════════════════════════════════════════╣
║  API Server:      http://localhost:${PORT}                       ║
║  WebSocket:       ws://localhost:${PORT}                         ║
║  Stocks Tracked:  ${HIGH_VOLATILITY_STOCKS.length} high-volatility S&P 500 stocks          ║
║  Scan Interval:   5 seconds                                   ║
║  Target Return:   5% daily                                    ║
╠═══════════════════════════════════════════════════════════════╣
║  Strategies Active:                                           ║
║  • VWAP Bounce/Rejection                                      ║
║  • Opening Range Breakout                                     ║
║  • Momentum Ignition                                          ║
║  • Mean Reversion (Bollinger)                                 ║
║  • Gap and Go                                                 ║
║  • EMA Crossover                                              ║
║  • Support/Resistance Breakout                                ║
╚═══════════════════════════════════════════════════════════════╝
    `);
  });
}

// Handle shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down...');
  if (signalEngine) {
    signalEngine.stop();
  }
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nShutting down...');
  if (signalEngine) {
    signalEngine.stop();
  }
  process.exit(0);
});

// Start
initialize().catch(console.error);
