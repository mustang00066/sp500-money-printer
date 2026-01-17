/**
 * Dashboard Screen
 * Main overview of trading activity and signals
 * Self-contained - scans market directly from the app
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { useStore } from '../store';
import { TradingSignal, Position } from '../types';
import { scanMarket, getEngineState } from '../services/signalEngine';
import { isMarketOpen, WATCHLIST_STOCKS } from '../services/marketData';

const { width } = Dimensions.get('window');

export default function DashboardScreen({ navigation }: any) {
  const {
    stats,
    signals,
    balance,
    todayPnL,
    activeSignals,
    isScanning,
    scanProgress,
    lastScanTime,
    setScanning,
    setScanProgress,
    setLastScanTime,
    addSignal,
    setStats,
    notificationSettings,
    positions,
    closePosition,
  } = useStore();

  const [refreshing, setRefreshing] = useState(false);
  const [marketOpen, setMarketOpen] = useState(false);

  // Check market status periodically
  useEffect(() => {
    const checkMarket = () => setMarketOpen(isMarketOpen());
    checkMarket();
    const interval = setInterval(checkMarket, 60000);
    return () => clearInterval(interval);
  }, []);

  // Send push notification for signal
  const sendNotification = async (signal: TradingSignal) => {
    if (!notificationSettings.enablePush) return;

    const title = `${signal.type === 'BUY' ? '🟢' : '🔴'} ${signal.type}: ${signal.symbol}`;
    const body = `$${signal.entry.toFixed(2)} | ${signal.strategy} | ${signal.confidence}% confidence`;

    await Notifications.scheduleNotificationAsync({
      content: { title, body, data: { signal } },
      trigger: null,
    });

    if (notificationSettings.enableVibration) {
      Haptics.notificationAsync(
        signal.type === 'BUY'
          ? Haptics.NotificationFeedbackType.Success
          : Haptics.NotificationFeedbackType.Warning
      );
    }
  };

  // Scan market for signals
  const runScan = useCallback(async () => {
    if (isScanning) return;

    setScanning(true);
    setScanProgress(0, WATCHLIST_STOCKS.length);

    try {
      await scanMarket(
        (signal) => {
          addSignal(signal);
          sendNotification(signal);
        },
        (current, total) => setScanProgress(current, total)
      );

      setLastScanTime(new Date());

      // Update stats
      const state = useStore.getState();
      setStats({
        totalSignals: state.signals.length,
        buySignals: state.signals.filter(s => s.type === 'BUY').length,
        sellSignals: state.signals.filter(s => s.type === 'SELL').length,
        strongSignals: state.signals.filter(s => s.strength === 'STRONG').length,
        lastSignalTime: state.signals[0]?.timestamp?.toString() || null,
        symbolsMonitored: WATCHLIST_STOCKS.length,
        isRunning: false,
        marketOpen: isMarketOpen(),
        uptimeSeconds: 0,
      });
    } catch (error) {
      console.error('Scan error:', error);
    } finally {
      setScanning(false);
    }
  }, [isScanning]);

  const onRefresh = async () => {
    setRefreshing(true);
    await runScan();
    setRefreshing(false);
  };

  const latestSignals = signals.slice(0, 5);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#22c55e" />
      }
    >
      {/* App Header with Icon */}
      <View style={styles.appHeader}>
        <Image
          source={require('../../assets/icon.png')}
          style={styles.appIcon}
        />
        <View style={styles.appTitleContainer}>
          <Text style={styles.appTitle}>Austin & Dave's</Text>
          <Text style={styles.appSubtitle}>Money Printer</Text>
        </View>
      </View>

      {/* Scan Status */}
      <View style={styles.connectionBar}>
        <View style={[styles.statusDot, { backgroundColor: marketOpen ? '#22c55e' : '#f59e0b' }]} />
        <Text style={styles.connectionText}>
          {marketOpen ? 'Market Open' : 'Market Closed'} • Self-Contained Mode
        </Text>
      </View>

      {/* Portfolio Card */}
      <LinearGradient
        colors={['#1e3a5f', '#0f172a']}
        style={styles.portfolioCard}
      >
        <Text style={styles.portfolioLabel}>Paper Trading Balance</Text>
        <Text style={styles.portfolioValue}>${balance.toLocaleString()}</Text>
        <View style={styles.pnlContainer}>
          <Text style={styles.pnlLabel}>Today's P&L</Text>
          <Text style={[
            styles.pnlValue,
            { color: todayPnL >= 0 ? '#22c55e' : '#ef4444' }
          ]}>
            {todayPnL >= 0 ? '+' : ''}${todayPnL.toFixed(2)}
          </Text>
        </View>
      </LinearGradient>

      {/* Scan Button */}
      <TouchableOpacity
        style={[styles.scanButton, isScanning && styles.scanButtonDisabled]}
        onPress={runScan}
        disabled={isScanning}
      >
        {isScanning ? (
          <View style={styles.scanningContainer}>
            <ActivityIndicator color="#fff" size="small" />
            <Text style={styles.scanButtonText}>
              Scanning... {scanProgress.current}/{scanProgress.total}
            </Text>
          </View>
        ) : (
          <>
            <Ionicons name="scan" size={20} color="#fff" />
            <Text style={styles.scanButtonText}>Scan Market for Signals</Text>
          </>
        )}
      </TouchableOpacity>

      {lastScanTime && (
        <Text style={styles.lastScanText}>
          Last scan: {lastScanTime.toLocaleTimeString()}
        </Text>
      )}

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <StatCard
          title="Total Signals"
          value={signals.length}
          icon="flash"
          color="#22c55e"
        />
        <StatCard
          title="Buy Signals"
          value={signals.filter(s => s.type === 'BUY').length}
          icon="trending-up"
          color="#22c55e"
        />
        <StatCard
          title="Sell Signals"
          value={signals.filter(s => s.type === 'SELL').length}
          icon="trending-down"
          color="#ef4444"
        />
        <StatCard
          title="Strong Signals"
          value={signals.filter(s => s.strength === 'STRONG').length}
          icon="star"
          color="#f59e0b"
        />
      </View>

      {/* Market Status */}
      <View style={styles.marketStatus}>
        <Ionicons
          name={marketOpen ? 'radio-button-on' : 'radio-button-off'}
          size={20}
          color={marketOpen ? '#22c55e' : '#64748b'}
        />
        <Text style={styles.marketStatusText}>
          {marketOpen ? 'Market Open' : 'Market Closed'}
        </Text>
        <Text style={styles.marketStatusDetail}>
          Monitoring {WATCHLIST_STOCKS.length} stocks
        </Text>
      </View>

      {/* Open Positions */}
      {positions.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Open Positions</Text>
            <Text style={styles.positionCount}>{positions.length} active</Text>
          </View>
          {positions.map((position, index) => (
            <PositionCard
              key={`${position.symbol}-${index}`}
              position={position}
              onClose={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                closePosition(position.symbol);
              }}
              onPress={() => navigation.navigate('StockDetail', { symbol: position.symbol })}
            />
          ))}
        </View>
      )}

      {/* Recent Signals */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Signals</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Signals')}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>
        {latestSignals.length > 0 ? (
          latestSignals.map((signal, index) => (
            <SignalCard
              key={`${signal.symbol}-${signal.timestamp}-${index}`}
              signal={signal}
              onPress={() => navigation.navigate('StockDetail', { symbol: signal.symbol })}
            />
          ))
        ) : (
          <View style={styles.noSignals}>
            <Ionicons name="scan" size={48} color="#64748b" />
            <Text style={styles.noSignalsText}>No signals yet</Text>
            <Text style={styles.noSignalsSubtext}>
              Tap "Scan Market" to analyze stocks and generate trading signals
            </Text>
          </View>
        )}
      </View>

      {/* 5% Target Warning */}
      <View style={styles.warningCard}>
        <Ionicons name="warning" size={24} color="#f59e0b" />
        <View style={styles.warningContent}>
          <Text style={styles.warningTitle}>Important Disclaimer</Text>
          <Text style={styles.warningText}>
            5% daily returns are extremely ambitious. Professional day traders
            typically aim for 0.5-1% daily. This tool provides signals, not
            guaranteed returns. Always use proper risk management.
          </Text>
        </View>
      </View>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

// Stat Card Component
function StatCard({ title, value, icon, color }: {
  title: string;
  value: number;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}) {
  return (
    <View style={styles.statCard}>
      <Ionicons name={icon} size={24} color={color} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statTitle}>{title}</Text>
    </View>
  );
}

// Signal Card Component
function SignalCard({ signal, onPress }: { signal: TradingSignal; onPress: () => void }) {
  const isBuy = signal.type === 'BUY';

  return (
    <TouchableOpacity style={styles.signalCard} onPress={onPress}>
      <View style={styles.signalLeft}>
        <View style={[
          styles.signalBadge,
          { backgroundColor: isBuy ? '#22c55e20' : '#ef444420' }
        ]}>
          <Ionicons
            name={isBuy ? 'trending-up' : 'trending-down'}
            size={16}
            color={isBuy ? '#22c55e' : '#ef4444'}
          />
        </View>
        <View>
          <Text style={styles.signalSymbol}>{signal.symbol}</Text>
          <Text style={styles.signalStrategy}>{signal.strategy}</Text>
        </View>
      </View>
      <View style={styles.signalRight}>
        <Text style={[
          styles.signalType,
          { color: isBuy ? '#22c55e' : '#ef4444' }
        ]}>
          {signal.type}
        </Text>
        <Text style={styles.signalPrice}>${signal.entry.toFixed(2)}</Text>
        <View style={styles.confidenceBar}>
          <View style={[
            styles.confidenceFill,
            {
              width: `${signal.confidence}%`,
              backgroundColor: signal.confidence > 70 ? '#22c55e' : '#f59e0b'
            }
          ]} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

// Position Card Component
function PositionCard({ position, onClose, onPress }: { position: Position; onClose: () => void; onPress: () => void }) {
  const isLong = position.type === 'LONG';

  return (
    <TouchableOpacity style={styles.positionCard} onPress={onPress}>
      <View style={styles.positionLeft}>
        <View style={[
          styles.positionBadge,
          { backgroundColor: isLong ? '#22c55e20' : '#ef444420' }
        ]}>
          <Ionicons
            name={isLong ? 'arrow-up' : 'arrow-down'}
            size={16}
            color={isLong ? '#22c55e' : '#ef4444'}
          />
        </View>
        <View>
          <Text style={styles.positionSymbol}>{position.symbol}</Text>
          <Text style={styles.positionDetails}>
            {position.quantity} shares @ ${position.entry.toFixed(2)}
          </Text>
        </View>
      </View>
      <View style={styles.positionRight}>
        <Text style={[
          styles.positionType,
          { color: isLong ? '#22c55e' : '#ef4444' }
        ]}>
          {position.type}
        </Text>
        <Text style={styles.positionValue}>
          ${(position.entry * position.quantity).toFixed(2)}
        </Text>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={(e) => {
            e.stopPropagation();
            onClose();
          }}
        >
          <Text style={styles.closeButtonText}>Close</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  appHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  appIcon: {
    width: 50,
    height: 50,
    borderRadius: 12,
  },
  appTitleContainer: {
    marginLeft: 12,
  },
  appTitle: {
    color: '#22c55e',
    fontSize: 18,
    fontWeight: 'bold',
  },
  appSubtitle: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: '600',
  },
  connectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#1e293b',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  connectionText: {
    color: '#94a3b8',
    fontSize: 12,
  },
  portfolioCard: {
    margin: 16,
    padding: 20,
    borderRadius: 16,
  },
  portfolioLabel: {
    color: '#94a3b8',
    fontSize: 14,
  },
  portfolioValue: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
    marginTop: 4,
  },
  pnlContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  pnlLabel: {
    color: '#94a3b8',
    fontSize: 14,
    marginRight: 8,
  },
  pnlValue: {
    fontSize: 18,
    fontWeight: '600',
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#22c55e',
    marginHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  scanButtonDisabled: {
    backgroundColor: '#1e293b',
  },
  scanningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scanButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  lastScanText: {
    color: '#64748b',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 8,
    marginTop: 16,
    marginBottom: 16,
  },
  statCard: {
    width: (width - 48) / 2,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    margin: 8,
    alignItems: 'center',
  },
  statValue: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 8,
  },
  statTitle: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 4,
  },
  marketStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#1e293b',
    marginHorizontal: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  marketStatusText: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
    flex: 1,
  },
  marketStatusDetail: {
    color: '#64748b',
    fontSize: 12,
  },
  section: {
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#f1f5f9',
    fontSize: 18,
    fontWeight: '600',
  },
  seeAll: {
    color: '#22c55e',
    fontSize: 14,
  },
  signalCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  signalLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  signalBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  signalSymbol: {
    color: '#f1f5f9',
    fontSize: 16,
    fontWeight: '600',
  },
  signalStrategy: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 2,
  },
  signalRight: {
    alignItems: 'flex-end',
  },
  signalType: {
    fontSize: 14,
    fontWeight: '600',
  },
  signalPrice: {
    color: '#f1f5f9',
    fontSize: 14,
    marginTop: 2,
  },
  confidenceBar: {
    width: 60,
    height: 4,
    backgroundColor: '#334155',
    borderRadius: 2,
    marginTop: 4,
    overflow: 'hidden',
  },
  confidenceFill: {
    height: '100%',
    borderRadius: 2,
  },
  noSignals: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: '#1e293b',
    borderRadius: 12,
  },
  noSignalsText: {
    color: '#f1f5f9',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 12,
  },
  noSignalsSubtext: {
    color: '#64748b',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 40,
  },
  warningCard: {
    flexDirection: 'row',
    backgroundColor: '#422006',
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  warningContent: {
    flex: 1,
    marginLeft: 12,
  },
  warningTitle: {
    color: '#fbbf24',
    fontSize: 14,
    fontWeight: '600',
  },
  warningText: {
    color: '#fcd34d',
    fontSize: 12,
    marginTop: 4,
    lineHeight: 18,
  },
  positionCount: {
    color: '#22c55e',
    fontSize: 14,
  },
  positionCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#3b82f6',
  },
  positionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  positionBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  positionSymbol: {
    color: '#f1f5f9',
    fontSize: 16,
    fontWeight: '600',
  },
  positionDetails: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 2,
  },
  positionRight: {
    alignItems: 'flex-end',
  },
  positionType: {
    fontSize: 12,
    fontWeight: '600',
  },
  positionValue: {
    color: '#f1f5f9',
    fontSize: 14,
    marginTop: 2,
  },
  closeButton: {
    backgroundColor: '#ef444420',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 4,
    marginTop: 6,
  },
  closeButtonText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '600',
  },
});
