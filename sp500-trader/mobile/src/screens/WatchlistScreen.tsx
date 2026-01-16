/**
 * Watchlist Screen
 * Manage stocks you're tracking
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store';

const POPULAR_STOCKS = [
  'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'META', 'NVDA', 'AMD',
  'NFLX', 'JPM', 'V', 'MA', 'DIS', 'BA', 'CRM', 'BKNG',
];

export default function WatchlistScreen({ navigation }: any) {
  const { watchlist, addToWatchlist, removeFromWatchlist } = useStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleAddStock = (symbol: string) => {
    if (watchlist.includes(symbol.toUpperCase())) {
      Alert.alert('Already Added', `${symbol} is already in your watchlist.`);
      return;
    }
    addToWatchlist(symbol.toUpperCase());
    setShowAddModal(false);
    setSearchQuery('');
  };

  const handleRemoveStock = (symbol: string) => {
    Alert.alert(
      'Remove Stock',
      `Remove ${symbol} from your watchlist?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => removeFromWatchlist(symbol),
        },
      ]
    );
  };

  const filteredStocks = POPULAR_STOCKS.filter(
    (symbol) =>
      symbol.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !watchlist.includes(symbol)
  );

  const renderWatchlistItem = ({ item: symbol }: { item: string }) => (
    <TouchableOpacity
      style={styles.watchlistItem}
      onPress={() => navigation.navigate('StockDetail', { symbol })}
    >
      <View style={styles.stockInfo}>
        <View style={styles.stockIcon}>
          <Text style={styles.stockIconText}>{symbol.substring(0, 2)}</Text>
        </View>
        <View>
          <Text style={styles.stockSymbol}>{symbol}</Text>
          <Text style={styles.stockLabel}>Tap to view details</Text>
        </View>
      </View>
      <View style={styles.stockActions}>
        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => handleRemoveStock(symbol)}
        >
          <Ionicons name="close" size={20} color="#ef4444" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Watchlist</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddModal(true)}
        >
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Watchlist Count */}
      <View style={styles.countBar}>
        <Ionicons name="eye" size={16} color="#64748b" />
        <Text style={styles.countText}>
          Tracking {watchlist.length} stock{watchlist.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Watchlist */}
      <FlatList
        data={watchlist}
        renderItem={renderWatchlistItem}
        keyExtractor={(item) => item}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="eye-off" size={48} color="#64748b" />
            <Text style={styles.emptyText}>No stocks in watchlist</Text>
            <Text style={styles.emptySubtext}>
              Add stocks to track signals and receive notifications
            </Text>
            <TouchableOpacity
              style={styles.emptyAddButton}
              onPress={() => setShowAddModal(true)}
            >
              <Ionicons name="add" size={20} color="#fff" />
              <Text style={styles.emptyAddButtonText}>Add Stocks</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Add Stock Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Stock</Text>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <Ionicons name="close" size={24} color="#f1f5f9" />
            </TouchableOpacity>
          </View>

          {/* Search */}
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color="#64748b" />
            <TextInput
              style={styles.searchInput}
              placeholder="Enter stock symbol..."
              placeholderTextColor="#64748b"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            {searchQuery.length >= 1 && (
              <TouchableOpacity
                style={styles.searchAddButton}
                onPress={() => handleAddStock(searchQuery)}
              >
                <Text style={styles.searchAddButtonText}>Add</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Popular Stocks */}
          <Text style={styles.sectionTitle}>Popular Stocks</Text>
          <View style={styles.popularGrid}>
            {filteredStocks.slice(0, 12).map((symbol) => (
              <TouchableOpacity
                key={symbol}
                style={styles.popularItem}
                onPress={() => handleAddStock(symbol)}
              >
                <Text style={styles.popularSymbol}>{symbol}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: {
    color: '#f1f5f9',
    fontSize: 20,
    fontWeight: 'bold',
  },
  addButton: {
    backgroundColor: '#22c55e',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#1e293b',
  },
  countText: {
    color: '#64748b',
    fontSize: 12,
    marginLeft: 8,
  },
  listContent: {
    padding: 16,
  },
  watchlistItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  stockInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stockIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  stockIconText: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: 'bold',
  },
  stockSymbol: {
    color: '#f1f5f9',
    fontSize: 16,
    fontWeight: '600',
  },
  stockLabel: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 2,
  },
  stockActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  removeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ef444420',
    alignItems: 'center',
    justifyContent: 'center',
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
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 40,
  },
  emptyAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#22c55e',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 20,
  },
  emptyAddButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  modalTitle: {
    color: '#f1f5f9',
    fontSize: 18,
    fontWeight: '600',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    margin: 16,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  searchInput: {
    flex: 1,
    color: '#f1f5f9',
    paddingVertical: 12,
    paddingHorizontal: 8,
    fontSize: 16,
  },
  searchAddButton: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  searchAddButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  sectionTitle: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '500',
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
  },
  popularGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
  },
  popularItem: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    margin: 4,
  },
  popularSymbol: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: '500',
  },
});
