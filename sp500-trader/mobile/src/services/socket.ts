/**
 * Socket.IO service for real-time communication with the server
 */

import { io, Socket } from 'socket.io-client';
import { useStore } from '../store';
import { TradingSignal, EngineStats } from '../types';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';

let socket: Socket | null = null;

export function connectToServer(serverUrl: string): void {
  if (socket?.connected) {
    socket.disconnect();
  }

  console.log('Connecting to:', serverUrl);

  socket = io(serverUrl, {
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    console.log('Connected to server');
    useStore.getState().setConnected(true);

    // Subscribe to watchlist
    const watchlist = useStore.getState().watchlist;
    socket?.emit('subscribe', watchlist);
  });

  socket.on('disconnect', () => {
    console.log('Disconnected from server');
    useStore.getState().setConnected(false);
  });

  socket.on('connect_error', (error) => {
    console.error('Connection error:', error);
    useStore.getState().setConnected(false);
  });

  // Handle stats updates
  socket.on('stats', (stats: EngineStats) => {
    useStore.getState().setStats(stats);
  });

  // Handle new signals
  socket.on('signal', async (signal: TradingSignal) => {
    console.log('New signal received:', signal.symbol, signal.type);

    const state = useStore.getState();
    state.addSignal(signal);

    // Check notification settings
    const settings = state.notificationSettings;

    // Check if we should notify
    const strengthOrder = ['WEAK', 'MODERATE', 'STRONG'];
    const minIndex = strengthOrder.indexOf(settings.minSignalStrength);
    const signalIndex = strengthOrder.indexOf(signal.strength);

    if (signalIndex < minIndex) return;
    if (signal.confidence < settings.minConfidence) return;
    if (settings.watchlistOnly && !state.watchlist.includes(signal.symbol)) return;

    // Send push notification
    if (settings.enablePush) {
      await sendPushNotification(signal);
    }

    // Haptic feedback
    if (settings.enableVibration) {
      Haptics.notificationAsync(
        signal.type === 'BUY'
          ? Haptics.NotificationFeedbackType.Success
          : Haptics.NotificationFeedbackType.Warning
      );
    }
  });

  // Handle active signals
  socket.on('activeSignals', (signals: TradingSignal[]) => {
    useStore.getState().setActiveSignals(signals);
  });

  // Handle symbol-specific signals
  socket.on('symbolSignal', (signal: TradingSignal) => {
    // Already handled by 'signal' event
  });
}

export function disconnectFromServer(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  useStore.getState().setConnected(false);
}

export function subscribeToSymbols(symbols: string[]): void {
  if (socket?.connected) {
    socket.emit('subscribe', symbols);
  }
}

export function unsubscribeFromSymbols(symbols: string[]): void {
  if (socket?.connected) {
    socket.emit('unsubscribe', symbols);
  }
}

export function requestAnalysis(symbol: string): void {
  if (socket?.connected) {
    socket.emit('analyze', symbol);
  }
}

export function getSocket(): Socket | null {
  return socket;
}

async function sendPushNotification(signal: TradingSignal): Promise<void> {
  const title = `${signal.type === 'BUY' ? '🟢' : '🔴'} ${signal.type}: ${signal.symbol}`;
  const body = `$${signal.entry.toFixed(2)} | ${signal.strategy} | Confidence: ${signal.confidence.toFixed(0)}%`;

  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data: { signal },
      sound: signal.type === 'BUY' ? 'buy.wav' : 'sell.wav',
      priority: Notifications.AndroidNotificationPriority.HIGH,
    },
    trigger: null, // Immediately
  });
}
