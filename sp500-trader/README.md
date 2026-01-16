# Austin & Dave's Money Printer 💰

A real-time S&P 500 day trading signal app with instant notifications, technical analysis, and proven trading strategies.

## Features

- **Real-time Market Data**: Live WebSocket feeds from Polygon.io and Yahoo Finance
- **7 Trading Strategies**: VWAP Bounce, Opening Range Breakout, Momentum Ignition, Mean Reversion, Gap and Go, EMA Crossover, Support/Resistance Breakout
- **Technical Indicators**: RSI, MACD, Bollinger Bands, VWAP, ATR, Stochastic, EMA (9/21/50/200)
- **Instant Notifications**: Push, SMS (Twilio), and Email alerts
- **Mobile App**: React Native app for iOS and Android
- **Backtesting System**: Validate strategies against historical data
- **Paper Trading**: Practice with simulated $10,000 balance

## Project Structure

```
sp500-trader/
├── src/                          # Backend server
│   ├── config/                   # Trading configuration
│   ├── data/                     # Market data & S&P 500 list
│   ├── indicators/               # Technical indicators
│   ├── strategies/               # Trading strategies
│   ├── signals/                  # Signal engine
│   ├── notifications/            # Multi-channel notifications
│   ├── backtest/                 # Backtesting system
│   ├── tests/                    # Unit tests
│   └── server.ts                 # Main server entry
├── mobile/                       # React Native mobile app
│   ├── src/
│   │   ├── components/
│   │   ├── screens/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── store.ts
│   ├── App.tsx
│   └── app.json
└── package.json
```

## Quick Start

### Backend Server

1. **Install dependencies:**
```bash
cd sp500-trader
npm install
```

2. **Configure environment variables:**
```bash
cp .env.example .env
# Edit .env with your API keys
```

3. **Run tests to validate everything works:**
```bash
npm test
# All 63 tests should pass
```

4. **Run the backtest simulation:**
```bash
npm run backtest
```

5. **Start the server:**
```bash
npm run dev
```

The server will start at http://localhost:3000

### Mobile App (iOS & Android)

1. **Install mobile dependencies:**
```bash
cd mobile
npm install
```

2. **Start Expo:**
```bash
npm start
```

3. **Run on device:**
- Scan QR code with Expo Go app (iOS/Android)
- Press `a` for Android emulator
- Press `i` for iOS simulator

### Build Production Apps

```bash
# Build for both platforms
npm run build:all

# Build for Android only
npm run build:android

# Build for iOS only
npm run build:ios
```

## API Keys Required

| Service | Purpose | Sign Up |
|---------|---------|---------|
| Polygon.io | Real-time stock data | [polygon.io](https://polygon.io) |
| Twilio | SMS notifications | [twilio.com](https://twilio.com) |
| SMTP | Email notifications | Your email provider |

## Trading Strategies Implemented

### 1. VWAP Bounce (Weight: 20%)
Institutions use VWAP for execution. Price bouncing off VWAP in trend direction is a high-probability setup.

### 2. Opening Range Breakout (Weight: 20%)
Trade breakouts above/below the first 15-30 minute range with volume confirmation.

### 3. Momentum Ignition (Weight: 15%)
Catch strong directional moves early when RSI crosses 50 with MACD histogram turning and volume surge.

### 4. Mean Reversion (Weight: 10%)
Fade extended moves when price hits Bollinger Band extremes with RSI overbought/oversold and volume exhaustion.

### 5. Gap and Go (Weight: 12%)
Trade morning gaps > 2% in direction of gap when price holds and volume confirms.

### 6. EMA Crossover (Weight: 13%)
9 EMA crossing 21 EMA with price above 50 EMA (bullish) or below 50 EMA (bearish).

### 7. Support/Resistance Breakout (Weight: 10%)
Breakouts above previous day high or below previous day low with volume confirmation.

## Configuration

Edit `src/config/trading-config.ts` to customize:

- Position sizing (default: 25% max per trade)
- Risk per trade (default: 1%)
- Stop loss / Take profit levels
- Indicator periods
- Strategy weights

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check |
| `/api/stats` | GET | Engine statistics |
| `/api/stocks` | GET | S&P 500 stock list |
| `/api/signals` | GET | Signal history |
| `/api/signals/active` | GET | Active signals |
| `/api/analyze/:symbol` | POST | Force analyze a stock |
| `/api/candles/:symbol` | GET | Get candle data |
| `/api/notifications/test` | POST | Send test notification |

## WebSocket Events

Connect to `ws://localhost:3000` for real-time updates:

| Event | Direction | Description |
|-------|-----------|-------------|
| `stats` | Server → Client | Engine statistics |
| `signal` | Server → Client | New trading signal |
| `activeSignals` | Server → Client | Active signals list |
| `subscribe` | Client → Server | Subscribe to symbols |
| `unsubscribe` | Client → Server | Unsubscribe from symbols |
| `analyze` | Client → Server | Request symbol analysis |

## Important Disclaimer

⚠️ **5% daily returns are NOT realistic long-term.**

- 5% daily compounded = 1,250%+ annual return
- Top hedge funds average 15-20% annually
- Professional day traders typically aim for 0.5-1% daily
- Studies show 70-90% of day traders lose money

This app provides **signals**, not guaranteed returns. Always:
- Use proper risk management
- Never trade with money you cannot afford to lose
- Paper trade first before using real money
- Educate yourself about trading before starting

## Based On

Strategies implemented based on methodologies from:
- **Andrew Aziz** - "How to Day Trade for a Living"
- **John Murphy** - "Technical Analysis of the Financial Markets"
- **Mark Douglas** - "Trading in the Zone"
- **Linda Raschke** - "Street Smarts"

## License

MIT License - Use responsibly!

---

Built with ❤️ by Austin & Dave
