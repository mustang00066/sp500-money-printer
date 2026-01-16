/**
 * Dashboard Screen
 * Main overview of trading activity and signals
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store';
import { TradingSignal } from '../types';

const { width } = Dimensions.get('window');

export default function DashboardScreen({ navigation }: any) {
  const { stats, signals, isConnected, balance, todayPnL, activeSignals } = useStore();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    // Refresh data
    setTimeout(() => setRefreshing(false), 1000);
  };

  const latestSignals = signals.slice(0, 5);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#22c55e" />
      }
    >
      {/* Connection Status */}
      <View style={styles.connectionBar}>
        <View style={[styles.statusDot, { backgroundColor: isConnected ? '#22c55e' : '#ef4444' }]} />
        <Text style={styles.connectionText}>
          {isConnected ? 'Connected to Signal Server' : 'Disconnected'}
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

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <StatCard
          title="Total Signals"
          value={stats?.totalSignals || 0}
          icon="flash"
          color="#22c55e"
        />
        <StatCard
          title="Buy Signals"
          value={stats?.buySignals || 0}
          icon="trending-up"
          color="#22c55e"
        />
        <StatCard
          title="Sell Signals"
          value={stats?.sellSignals || 0}
          icon="trending-down"
          color="#ef4444"
        />
        <StatCard
          title="Strong Signals"
          value={stats?.strongSignals || 0}
          icon="star"
          color="#f59e0b"
        />
      </View>

      {/* Market Status */}
      <View style={styles.marketStatus}>
        <Ionicons
          name={stats?.marketOpen ? 'radio-button-on' : 'radio-button-off'}
          size={20}
          color={stats?.marketOpen ? '#22c55e' : '#64748b'}
        />
        <Text style={styles.marketStatusText}>
          {stats?.marketOpen ? 'Market Open' : 'Market Closed'}
        </Text>
        <Text style={styles.marketStatusDetail}>
          Monitoring {stats?.symbolsMonitored || 0} stocks
        </Text>
      </View>

      {/* Active Signals */}
      {activeSignals.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Active Signals</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Signals')}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>
          {activeSignals.slice(0, 3).map((signal, index) => (
            <SignalCard
              key={`${signal.symbol}-${index}`}
              signal={signal}
              onPress={() => navigation.navigate('StockDetail', { symbol: signal.symbol })}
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
              key={`${signal.symbol}-${index}`}
              signal={signal}
              onPress={() => navigation.navigate('StockDetail', { symbol: signal.symbol })}
            />
          ))
        ) : (
          <View style={styles.noSignals}>
            <Ionicons name="radio" size={48} color="#64748b" />
            <Text style={styles.noSignalsText}>Waiting for signals...</Text>
            <Text style={styles.noSignalsSubtext}>
              Signals will appear when trading opportunities are detected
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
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
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 8,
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
});
