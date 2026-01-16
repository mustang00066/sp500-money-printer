/**
 * Signals Screen
 * View all trading signals with filtering
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store';
import { TradingSignal, SignalType, SignalStrength } from '../types';
import { format } from 'date-fns';

type FilterType = 'ALL' | 'BUY' | 'SELL';
type StrengthFilter = 'ALL' | 'STRONG' | 'MODERATE' | 'WEAK';

export default function SignalsScreen({ navigation }: any) {
  const { signals } = useStore();
  const [filterType, setFilterType] = useState<FilterType>('ALL');
  const [strengthFilter, setStrengthFilter] = useState<StrengthFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSignals = useMemo(() => {
    return signals.filter((signal) => {
      // Type filter
      if (filterType !== 'ALL' && signal.type !== filterType) return false;

      // Strength filter
      if (strengthFilter !== 'ALL' && signal.strength !== strengthFilter) return false;

      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          signal.symbol.toLowerCase().includes(query) ||
          signal.strategy.toLowerCase().includes(query)
        );
      }

      return true;
    });
  }, [signals, filterType, strengthFilter, searchQuery]);

  const renderSignal = ({ item: signal }: { item: TradingSignal }) => (
    <TouchableOpacity
      style={styles.signalCard}
      onPress={() => navigation.navigate('StockDetail', { symbol: signal.symbol })}
    >
      <View style={styles.signalHeader}>
        <View style={styles.signalHeaderLeft}>
          <View style={[
            styles.typeBadge,
            { backgroundColor: signal.type === 'BUY' ? '#22c55e20' : '#ef444420' }
          ]}>
            <Ionicons
              name={signal.type === 'BUY' ? 'trending-up' : 'trending-down'}
              size={16}
              color={signal.type === 'BUY' ? '#22c55e' : '#ef4444'}
            />
            <Text style={[
              styles.typeText,
              { color: signal.type === 'BUY' ? '#22c55e' : '#ef4444' }
            ]}>
              {signal.type}
            </Text>
          </View>
          <View style={[
            styles.strengthBadge,
            {
              backgroundColor:
                signal.strength === 'STRONG' ? '#22c55e20' :
                signal.strength === 'MODERATE' ? '#f59e0b20' : '#64748b20'
            }
          ]}>
            <Text style={[
              styles.strengthText,
              {
                color:
                  signal.strength === 'STRONG' ? '#22c55e' :
                  signal.strength === 'MODERATE' ? '#f59e0b' : '#64748b'
              }
            ]}>
              {signal.strength}
            </Text>
          </View>
        </View>
        <Text style={styles.timeText}>
          {format(new Date(signal.timestamp), 'HH:mm')}
        </Text>
      </View>

      <View style={styles.signalBody}>
        <Text style={styles.symbolText}>{signal.symbol}</Text>
        <Text style={styles.strategyText}>{signal.strategy}</Text>
      </View>

      <View style={styles.priceRow}>
        <View style={styles.priceItem}>
          <Text style={styles.priceLabel}>Entry</Text>
          <Text style={styles.priceValue}>${signal.entry.toFixed(2)}</Text>
        </View>
        <View style={styles.priceItem}>
          <Text style={styles.priceLabel}>Stop Loss</Text>
          <Text style={[styles.priceValue, { color: '#ef4444' }]}>
            ${signal.stopLoss.toFixed(2)}
          </Text>
        </View>
        <View style={styles.priceItem}>
          <Text style={styles.priceLabel}>Target</Text>
          <Text style={[styles.priceValue, { color: '#22c55e' }]}>
            ${signal.target1.toFixed(2)}
          </Text>
        </View>
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>R:R</Text>
          <Text style={styles.metricValue}>{signal.riskRewardRatio.toFixed(1)}:1</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>RSI</Text>
          <Text style={styles.metricValue}>{signal.indicators.rsi.toFixed(0)}</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>VWAP</Text>
          <Text style={[
            styles.metricValue,
            { color: signal.indicators.vwapPosition === 'above' ? '#22c55e' : '#ef4444' }
          ]}>
            {signal.indicators.vwapPosition.toUpperCase()}
          </Text>
        </View>
        <View style={styles.confidenceContainer}>
          <Text style={styles.confidenceLabel}>Confidence</Text>
          <View style={styles.confidenceBarBg}>
            <View style={[
              styles.confidenceBarFill,
              {
                width: `${signal.confidence}%`,
                backgroundColor: signal.confidence > 70 ? '#22c55e' : '#f59e0b'
              }
            ]} />
          </View>
          <Text style={styles.confidenceValue}>{signal.confidence.toFixed(0)}%</Text>
        </View>
      </View>

      <View style={styles.reasonsContainer}>
        {signal.reasons.slice(0, 2).map((reason, index) => (
          <View key={index} style={styles.reasonItem}>
            <Ionicons name="checkmark-circle" size={14} color="#22c55e" />
            <Text style={styles.reasonText}>{reason}</Text>
          </View>
        ))}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#64748b" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by symbol or strategy..."
          placeholderTextColor="#64748b"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color="#64748b" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filters */}
      <View style={styles.filtersContainer}>
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterButton, filterType === 'ALL' && styles.filterButtonActive]}
            onPress={() => setFilterType('ALL')}
          >
            <Text style={[styles.filterText, filterType === 'ALL' && styles.filterTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              filterType === 'BUY' && styles.filterButtonBuy
            ]}
            onPress={() => setFilterType('BUY')}
          >
            <Ionicons name="trending-up" size={14} color={filterType === 'BUY' ? '#fff' : '#22c55e'} />
            <Text style={[styles.filterText, filterType === 'BUY' && styles.filterTextActive]}>
              Buy
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              filterType === 'SELL' && styles.filterButtonSell
            ]}
            onPress={() => setFilterType('SELL')}
          >
            <Ionicons name="trending-down" size={14} color={filterType === 'SELL' ? '#fff' : '#ef4444'} />
            <Text style={[styles.filterText, filterType === 'SELL' && styles.filterTextActive]}>
              Sell
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filterRow}>
          {(['ALL', 'STRONG', 'MODERATE', 'WEAK'] as StrengthFilter[]).map((strength) => (
            <TouchableOpacity
              key={strength}
              style={[
                styles.strengthFilterButton,
                strengthFilter === strength && styles.strengthFilterActive
              ]}
              onPress={() => setStrengthFilter(strength)}
            >
              <Text style={[
                styles.strengthFilterText,
                strengthFilter === strength && styles.strengthFilterTextActive
              ]}>
                {strength}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Signal Count */}
      <View style={styles.countBar}>
        <Text style={styles.countText}>
          {filteredSignals.length} signal{filteredSignals.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Signals List */}
      <FlatList
        data={filteredSignals}
        renderItem={renderSignal}
        keyExtractor={(item, index) => `${item.symbol}-${item.timestamp}-${index}`}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="flash-off" size={48} color="#64748b" />
            <Text style={styles.emptyText}>No signals match your filters</Text>
            <Text style={styles.emptySubtext}>
              Try adjusting your filter criteria
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    marginHorizontal: 16,
    marginTop: 16,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  searchInput: {
    flex: 1,
    color: '#f1f5f9',
    paddingVertical: 12,
    paddingHorizontal: 8,
    fontSize: 14,
  },
  filtersContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  filterRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  filterButtonActive: {
    backgroundColor: '#334155',
  },
  filterButtonBuy: {
    backgroundColor: '#22c55e',
  },
  filterButtonSell: {
    backgroundColor: '#ef4444',
  },
  filterText: {
    color: '#94a3b8',
    fontSize: 14,
    marginLeft: 4,
  },
  filterTextActive: {
    color: '#fff',
  },
  strengthFilterButton: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginRight: 8,
  },
  strengthFilterActive: {
    backgroundColor: '#334155',
  },
  strengthFilterText: {
    color: '#64748b',
    fontSize: 12,
  },
  strengthFilterTextActive: {
    color: '#f1f5f9',
  },
  countBar: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  countText: {
    color: '#64748b',
    fontSize: 12,
  },
  listContent: {
    padding: 16,
  },
  signalCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  signalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  signalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  strengthBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  strengthText: {
    fontSize: 10,
    fontWeight: '500',
  },
  timeText: {
    color: '#64748b',
    fontSize: 12,
  },
  signalBody: {
    marginBottom: 12,
  },
  symbolText: {
    color: '#f1f5f9',
    fontSize: 20,
    fontWeight: 'bold',
  },
  strategyText: {
    color: '#94a3b8',
    fontSize: 14,
    marginTop: 2,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  priceItem: {
    alignItems: 'center',
  },
  priceLabel: {
    color: '#64748b',
    fontSize: 10,
  },
  priceValue: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  metric: {
    alignItems: 'center',
    marginRight: 16,
  },
  metricLabel: {
    color: '#64748b',
    fontSize: 10,
  },
  metricValue: {
    color: '#f1f5f9',
    fontSize: 12,
    fontWeight: '500',
  },
  confidenceContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  confidenceLabel: {
    color: '#64748b',
    fontSize: 10,
    marginRight: 8,
  },
  confidenceBarBg: {
    width: 60,
    height: 4,
    backgroundColor: '#334155',
    borderRadius: 2,
    overflow: 'hidden',
  },
  confidenceBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  confidenceValue: {
    color: '#f1f5f9',
    fontSize: 10,
    marginLeft: 8,
    width: 30,
    textAlign: 'right',
  },
  reasonsContainer: {
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: 12,
  },
  reasonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  reasonText: {
    color: '#94a3b8',
    fontSize: 12,
    marginLeft: 8,
    flex: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    color: '#f1f5f9',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 16,
  },
  emptySubtext: {
    color: '#64748b',
    fontSize: 14,
    marginTop: 4,
  },
});
