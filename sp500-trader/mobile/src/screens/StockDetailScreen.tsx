/**
 * Stock Detail Screen
 * View detailed analysis and signals for a specific stock
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store';
import { analyzeSymbol } from '../services/signalEngine';
import { TradingSignal } from '../types';

const { width } = Dimensions.get('window');

export default function StockDetailScreen({ route, navigation }: any) {
  const { symbol } = route.params;
  const { signals, watchlist, addToWatchlist, removeFromWatchlist, addSignal } = useStore();
  const [loading, setLoading] = useState(false);

  const isInWatchlist = watchlist.includes(symbol);
  const stockSignals = signals.filter((s) => s.symbol === symbol);
  const latestSignal = stockSignals[0];

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => {
            if (isInWatchlist) {
              removeFromWatchlist(symbol);
            } else {
              addToWatchlist(symbol);
            }
          }}
        >
          <Ionicons
            name={isInWatchlist ? 'eye' : 'eye-outline'}
            size={24}
            color={isInWatchlist ? '#22c55e' : '#64748b'}
          />
        </TouchableOpacity>
      ),
    });
  }, [isInWatchlist, symbol]);

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      const newSignals = await analyzeSymbol(symbol);
      newSignals.forEach(signal => addSignal(signal));
    } catch (error) {
      console.error('Analysis error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDateTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <ScrollView style={styles.container}>
      {/* Stock Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.symbol}>{symbol}</Text>
          <View style={[
            styles.watchlistBadge,
            { backgroundColor: isInWatchlist ? '#22c55e20' : '#1e293b' }
          ]}>
            <Ionicons
              name={isInWatchlist ? 'eye' : 'eye-outline'}
              size={14}
              color={isInWatchlist ? '#22c55e' : '#64748b'}
            />
            <Text style={[
              styles.watchlistText,
              { color: isInWatchlist ? '#22c55e' : '#64748b' }
            ]}>
              {isInWatchlist ? 'Watching' : 'Not Watching'}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.analyzeButton}
          onPress={handleAnalyze}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="analytics" size={18} color="#fff" />
              <Text style={styles.analyzeButtonText}>Analyze</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Latest Signal Card */}
      {latestSignal ? (
        <View style={styles.signalCard}>
          <View style={styles.signalHeader}>
            <View style={[
              styles.signalBadge,
              { backgroundColor: latestSignal.type === 'BUY' ? '#22c55e' : '#ef4444' }
            ]}>
              <Ionicons
                name={latestSignal.type === 'BUY' ? 'trending-up' : 'trending-down'}
                size={18}
                color="#fff"
              />
              <Text style={styles.signalBadgeText}>{latestSignal.type}</Text>
            </View>
            <Text style={styles.signalTime}>
              {formatTime(latestSignal.timestamp)}
            </Text>
          </View>

          <Text style={styles.signalStrategy}>{latestSignal.strategy}</Text>

          {/* Price Levels */}
          <View style={styles.priceLevels}>
            <View style={styles.priceLevel}>
              <Text style={styles.priceLevelLabel}>Entry</Text>
              <Text style={styles.priceLevelValue}>${latestSignal.entry.toFixed(2)}</Text>
            </View>
            <View style={styles.priceLevel}>
              <Text style={styles.priceLevelLabel}>Stop Loss</Text>
              <Text style={[styles.priceLevelValue, { color: '#ef4444' }]}>
                ${latestSignal.stopLoss.toFixed(2)}
              </Text>
            </View>
            <View style={styles.priceLevel}>
              <Text style={styles.priceLevelLabel}>Take Profit</Text>
              <Text style={[styles.priceLevelValue, { color: '#22c55e' }]}>
                ${latestSignal.takeProfit.toFixed(2)}
              </Text>
            </View>
          </View>

          {/* Risk/Reward Info */}
          <View style={styles.rrInfo}>
            <Text style={styles.rrLabel}>Risk/Reward Ratio</Text>
            <Text style={styles.rrValue}>2:1</Text>
            <Text style={styles.rrDetail}>
              Risk: ${Math.abs(latestSignal.entry - latestSignal.stopLoss).toFixed(2)} |
              Reward: ${Math.abs(latestSignal.takeProfit - latestSignal.entry).toFixed(2)}
            </Text>
          </View>

          {/* Metrics */}
          <View style={styles.metrics}>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Strength</Text>
              <View style={[
                styles.strengthBadge,
                {
                  backgroundColor:
                    latestSignal.strength === 'STRONG' ? '#22c55e20' :
                    latestSignal.strength === 'MODERATE' ? '#f59e0b20' : '#64748b20'
                }
              ]}>
                <Text style={[
                  styles.strengthText,
                  {
                    color:
                      latestSignal.strength === 'STRONG' ? '#22c55e' :
                      latestSignal.strength === 'MODERATE' ? '#f59e0b' : '#64748b'
                  }
                ]}>
                  {latestSignal.strength}
                </Text>
              </View>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Confidence</Text>
              <Text style={styles.metricValue}>{latestSignal.confidence}%</Text>
            </View>
          </View>

          {/* Indicators */}
          <View style={styles.indicatorsSection}>
            <Text style={styles.indicatorsSectionTitle}>Technical Indicators</Text>
            <View style={styles.indicatorsGrid}>
              <View style={styles.indicator}>
                <Text style={styles.indicatorLabel}>RSI</Text>
                <Text style={[
                  styles.indicatorValue,
                  {
                    color:
                      latestSignal.indicators.rsi < 30 ? '#22c55e' :
                      latestSignal.indicators.rsi > 70 ? '#ef4444' : '#f1f5f9'
                  }
                ]}>
                  {latestSignal.indicators.rsi.toFixed(1)}
                </Text>
              </View>
              <View style={styles.indicator}>
                <Text style={styles.indicatorLabel}>MACD</Text>
                <Text style={[
                  styles.indicatorValue,
                  { color: latestSignal.indicators.macd > 0 ? '#22c55e' : '#ef4444' }
                ]}>
                  {latestSignal.indicators.macd > 0 ? '+' : ''}
                  {latestSignal.indicators.macd.toFixed(3)}
                </Text>
              </View>
              <View style={styles.indicator}>
                <Text style={styles.indicatorLabel}>VWAP</Text>
                <Text style={styles.indicatorValue}>
                  ${latestSignal.indicators.vwap.toFixed(2)}
                </Text>
              </View>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.noSignalCard}>
          <Ionicons name="analytics-outline" size={48} color="#64748b" />
          <Text style={styles.noSignalTitle}>No Signals for {symbol}</Text>
          <Text style={styles.noSignalSubtext}>
            Tap "Analyze" to scan this stock for trading opportunities
          </Text>
        </View>
      )}

      {/* Signal History */}
      {stockSignals.length > 1 && (
        <View style={styles.historySection}>
          <Text style={styles.historySectionTitle}>Signal History</Text>
          {stockSignals.slice(1, 6).map((signal, index) => (
            <View key={index} style={styles.historyItem}>
              <View style={[
                styles.historyBadge,
                { backgroundColor: signal.type === 'BUY' ? '#22c55e20' : '#ef444420' }
              ]}>
                <Ionicons
                  name={signal.type === 'BUY' ? 'trending-up' : 'trending-down'}
                  size={14}
                  color={signal.type === 'BUY' ? '#22c55e' : '#ef4444'}
                />
              </View>
              <View style={styles.historyInfo}>
                <Text style={styles.historyStrategy}>{signal.strategy}</Text>
                <Text style={styles.historyTime}>
                  {formatDateTime(signal.timestamp)}
                </Text>
              </View>
              <Text style={styles.historyPrice}>${signal.entry.toFixed(2)}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  headerButton: {
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerLeft: {
    flex: 1,
  },
  symbol: {
    color: '#f1f5f9',
    fontSize: 28,
    fontWeight: 'bold',
  },
  watchlistBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  watchlistText: {
    fontSize: 12,
    marginLeft: 4,
  },
  analyzeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  analyzeButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  signalCard: {
    backgroundColor: '#1e293b',
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 20,
  },
  signalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  signalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  signalBadgeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  signalTime: {
    color: '#64748b',
    fontSize: 12,
  },
  signalStrategy: {
    color: '#94a3b8',
    fontSize: 16,
    marginBottom: 20,
  },
  priceLevels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  priceLevel: {
    alignItems: 'center',
  },
  priceLevelLabel: {
    color: '#64748b',
    fontSize: 11,
  },
  priceLevelValue: {
    color: '#f1f5f9',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },
  rrInfo: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  rrLabel: {
    color: '#64748b',
    fontSize: 11,
  },
  rrValue: {
    color: '#22c55e',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 4,
  },
  rrDetail: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 4,
  },
  metrics: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  metric: {
    alignItems: 'center',
  },
  metricLabel: {
    color: '#64748b',
    fontSize: 11,
  },
  metricValue: {
    color: '#f1f5f9',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 4,
  },
  strengthBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 4,
  },
  strengthText: {
    fontSize: 12,
    fontWeight: '600',
  },
  indicatorsSection: {
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: 16,
  },
  indicatorsSectionTitle: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 12,
  },
  indicatorsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  indicator: {
    alignItems: 'center',
  },
  indicatorLabel: {
    color: '#64748b',
    fontSize: 10,
  },
  indicatorValue: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },
  noSignalCard: {
    backgroundColor: '#1e293b',
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
  },
  noSignalTitle: {
    color: '#f1f5f9',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  noSignalSubtext: {
    color: '#64748b',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  historySection: {
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  historySectionTitle: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  historyBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  historyInfo: {
    flex: 1,
  },
  historyStrategy: {
    color: '#f1f5f9',
    fontSize: 14,
  },
  historyTime: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  historyPrice: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: '600',
  },
});
