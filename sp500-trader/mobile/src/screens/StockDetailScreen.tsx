/**
 * Stock Detail Screen
 * View detailed analysis and signals for a specific stock
 * Execute paper trades from signals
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
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useStore } from '../store';
import { analyzeSymbol } from '../services/signalEngine';
import { getQuote } from '../services/marketData';
import { TradingSignal, Position } from '../types';

const { width } = Dimensions.get('window');

export default function StockDetailScreen({ route, navigation }: any) {
  const { symbol } = route.params;
  const { signals, watchlist, addToWatchlist, removeFromWatchlist, addSignal, balance, positions, addPosition, sellShares, updatePosition, closePosition } = useStore();
  const [loading, setLoading] = useState(false);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [showManualBuyModal, setShowManualBuyModal] = useState(false);
  const [showSellModal, setShowSellModal] = useState(false);
  const [showEditStopLoss, setShowEditStopLoss] = useState(false);
  const [shareQuantity, setShareQuantity] = useState('10');
  const [sellQuantity, setSellQuantity] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [newStopLoss, setNewStopLoss] = useState('');
  const [newTakeProfit, setNewTakeProfit] = useState('');
  const [analyzeFeedback, setAnalyzeFeedback] = useState<string | null>(null);
  // Manual buy inputs
  const [manualBuyPrice, setManualBuyPrice] = useState('');
  const [manualBuyQuantity, setManualBuyQuantity] = useState('10');
  const [manualStopLoss, setManualStopLoss] = useState('');
  const [manualTakeProfit, setManualTakeProfit] = useState('');
  const [loadingPrice, setLoadingPrice] = useState(false);

  const isInWatchlist = watchlist.includes(symbol);
  const stockSignals = signals.filter((s) => s.symbol === symbol);
  const latestSignal = stockSignals[0];
  const existingPosition = positions.find(p => p.symbol === symbol);

  // Initialize sell modal values when position exists
  useEffect(() => {
    if (existingPosition) {
      setSellQuantity(existingPosition.quantity.toString());
      setSellPrice(existingPosition.entry.toFixed(2)); // Default to entry price, user can change
      setNewStopLoss(existingPosition.stopLoss.toFixed(2));
      setNewTakeProfit(existingPosition.target.toFixed(2));
    }
  }, [existingPosition]);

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
    setAnalyzeFeedback(null);
    try {
      const newSignals = await analyzeSymbol(symbol);
      if (newSignals.length > 0) {
        newSignals.forEach(signal => addSignal(signal));
        setAnalyzeFeedback(`Found ${newSignals.length} signal${newSignals.length > 1 ? 's' : ''}!`);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setAnalyzeFeedback('No signals found');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
      // Clear feedback after 3 seconds
      setTimeout(() => setAnalyzeFeedback(null), 3000);
    } catch (error) {
      console.error('Analysis error:', error);
      setAnalyzeFeedback('Analysis failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteTrade = () => {
    if (!latestSignal) return;

    const qty = parseInt(shareQuantity);
    if (isNaN(qty) || qty <= 0) {
      Alert.alert('Invalid Quantity', 'Please enter a valid number of shares');
      return;
    }

    const totalCost = latestSignal.entry * qty;
    if (totalCost > balance) {
      Alert.alert('Insufficient Funds', `You need $${totalCost.toFixed(2)} but only have $${balance.toFixed(2)}`);
      return;
    }

    if (existingPosition) {
      Alert.alert('Position Exists', `You already have an open position in ${symbol}. Close it first.`);
      return;
    }

    const position: Position = {
      symbol: symbol,
      type: latestSignal.type === 'BUY' ? 'LONG' : 'SHORT',
      entry: latestSignal.entry,
      quantity: qty,
      stopLoss: latestSignal.stopLoss,
      target: latestSignal.takeProfit,
      openedAt: new Date().toISOString(),
      pnl: 0,
      pnlPercent: 0,
    };

    addPosition(position);
    setShowTradeModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    Alert.alert(
      'Trade Executed!',
      `${latestSignal.type} ${qty} shares of ${symbol} at $${latestSignal.entry.toFixed(2)}\n\nTotal: $${totalCost.toFixed(2)}\nStop Loss: $${latestSignal.stopLoss.toFixed(2)}\nTarget: $${latestSignal.takeProfit.toFixed(2)}`,
      [{ text: 'OK' }]
    );
  };

  const handleSellShares = () => {
    if (!existingPosition) return;

    const qty = parseInt(sellQuantity);
    const price = parseFloat(sellPrice);

    if (isNaN(qty) || qty <= 0) {
      Alert.alert('Invalid Quantity', 'Please enter a valid number of shares to sell');
      return;
    }

    if (qty > existingPosition.quantity) {
      Alert.alert('Too Many Shares', `You only have ${existingPosition.quantity} shares to sell`);
      return;
    }

    if (isNaN(price) || price <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid sell price');
      return;
    }

    const proceeds = qty * price;
    const costBasis = qty * existingPosition.entry;
    const profitLoss = proceeds - costBasis;
    const isFullSell = qty >= existingPosition.quantity;

    sellShares(symbol, qty, price);
    setShowSellModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    Alert.alert(
      isFullSell ? 'Position Closed!' : 'Shares Sold!',
      `Sold ${qty} shares at $${price.toFixed(2)}\n\nProceeds: $${proceeds.toFixed(2)}\nP&L: ${profitLoss >= 0 ? '+' : ''}$${profitLoss.toFixed(2)}`,
      [{ text: 'OK' }]
    );
  };

  const handleUpdateStopLoss = () => {
    if (!existingPosition) return;

    const stopLoss = parseFloat(newStopLoss);
    const takeProfit = parseFloat(newTakeProfit);

    if (isNaN(stopLoss) || stopLoss <= 0) {
      Alert.alert('Invalid Stop Loss', 'Please enter a valid stop loss price');
      return;
    }

    if (isNaN(takeProfit) || takeProfit <= 0) {
      Alert.alert('Invalid Take Profit', 'Please enter a valid take profit price');
      return;
    }

    updatePosition(symbol, { stopLoss, target: takeProfit });
    setShowEditStopLoss(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    Alert.alert('Position Updated!', `Stop Loss: $${stopLoss.toFixed(2)}\nTake Profit: $${takeProfit.toFixed(2)}`);
  };

  const handleClosePosition = () => {
    if (!existingPosition) return;

    Alert.alert(
      'Close Position',
      `Close your entire position of ${existingPosition.quantity} shares?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Close Position',
          style: 'destructive',
          onPress: () => {
            closePosition(symbol);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
        }
      ]
    );
  };

  const openManualBuyModal = async () => {
    setShowManualBuyModal(true);
    setLoadingPrice(true);
    setManualBuyPrice('');
    setManualStopLoss('');
    setManualTakeProfit('');

    try {
      const quote = await getQuote(symbol);
      if (quote) {
        setManualBuyPrice(quote.price.toFixed(2));
      }
    } catch (error) {
      console.error('Error fetching price:', error);
    } finally {
      setLoadingPrice(false);
    }
  };

  const handleManualBuy = () => {
    const price = parseFloat(manualBuyPrice);
    const qty = parseInt(manualBuyQuantity);
    // Stop loss and take profit are optional - use 0 if not provided
    const stopLoss = manualStopLoss ? parseFloat(manualStopLoss) : 0;
    const takeProfit = manualTakeProfit ? parseFloat(manualTakeProfit) : 0;

    if (isNaN(price) || price <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid buy price');
      return;
    }

    if (isNaN(qty) || qty <= 0) {
      Alert.alert('Invalid Quantity', 'Please enter a valid number of shares');
      return;
    }

    const totalCost = price * qty;
    if (totalCost > balance) {
      Alert.alert('Insufficient Funds', `You need $${totalCost.toFixed(2)} but only have $${balance.toFixed(2)}`);
      return;
    }

    if (existingPosition) {
      Alert.alert('Position Exists', `You already have an open position in ${symbol}. Close it first.`);
      return;
    }

    const position: Position = {
      symbol: symbol,
      type: 'LONG',
      entry: price,
      quantity: qty,
      stopLoss: stopLoss,
      target: takeProfit,
      openedAt: new Date().toISOString(),
      pnl: 0,
      pnlPercent: 0,
    };

    addPosition(position);
    setShowManualBuyModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    let message = `Bought ${qty} shares of ${symbol} at $${price.toFixed(2)}\n\nTotal: $${totalCost.toFixed(2)}`;
    if (stopLoss > 0) message += `\nStop Loss: $${stopLoss.toFixed(2)}`;
    if (takeProfit > 0) message += `\nTarget: $${takeProfit.toFixed(2)}`;

    Alert.alert('Trade Executed!', message, [{ text: 'OK' }]);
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
        <View style={styles.headerButtons}>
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
          {!existingPosition && (
            <TouchableOpacity
              style={styles.buyButton}
              onPress={openManualBuyModal}
            >
              <Ionicons name="cart" size={18} color="#fff" />
              <Text style={styles.buyButtonText}>Buy</Text>
            </TouchableOpacity>
          )}
        </View>
        {analyzeFeedback && (
          <Text style={styles.analyzeFeedback}>{analyzeFeedback}</Text>
        )}
      </View>

      {/* Your Position Card */}
      {existingPosition && (
        <View style={styles.positionCard}>
          <View style={styles.positionHeader}>
            <Text style={styles.positionTitle}>Your Position</Text>
            <View style={[
              styles.positionTypeBadge,
              { backgroundColor: existingPosition.type === 'LONG' ? '#22c55e20' : '#ef444420' }
            ]}>
              <Ionicons
                name={existingPosition.type === 'LONG' ? 'arrow-up' : 'arrow-down'}
                size={14}
                color={existingPosition.type === 'LONG' ? '#22c55e' : '#ef4444'}
              />
              <Text style={[
                styles.positionTypeText,
                { color: existingPosition.type === 'LONG' ? '#22c55e' : '#ef4444' }
              ]}>
                {existingPosition.type}
              </Text>
            </View>
          </View>

          <View style={styles.positionDetails}>
            <View style={styles.positionDetailRow}>
              <Text style={styles.positionDetailLabel}>Shares</Text>
              <Text style={styles.positionDetailValue}>{existingPosition.quantity}</Text>
            </View>
            <View style={styles.positionDetailRow}>
              <Text style={styles.positionDetailLabel}>Entry Price</Text>
              <Text style={styles.positionDetailValue}>${existingPosition.entry.toFixed(2)}</Text>
            </View>
            <View style={styles.positionDetailRow}>
              <Text style={styles.positionDetailLabel}>Total Value</Text>
              <Text style={styles.positionDetailValue}>
                ${(existingPosition.quantity * existingPosition.entry).toFixed(2)}
              </Text>
            </View>
            <View style={styles.positionDetailRow}>
              <Text style={styles.positionDetailLabel}>Stop Loss</Text>
              <Text style={[styles.positionDetailValue, { color: '#ef4444' }]}>
                ${existingPosition.stopLoss.toFixed(2)}
              </Text>
            </View>
            <View style={styles.positionDetailRow}>
              <Text style={styles.positionDetailLabel}>Take Profit</Text>
              <Text style={[styles.positionDetailValue, { color: '#22c55e' }]}>
                ${existingPosition.target.toFixed(2)}
              </Text>
            </View>
          </View>

          <View style={styles.positionActions}>
            <TouchableOpacity
              style={styles.sellButton}
              onPress={() => setShowSellModal(true)}
            >
              <Ionicons name="cash-outline" size={18} color="#fff" />
              <Text style={styles.sellButtonText}>Sell Shares</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.editStopLossButton}
              onPress={() => setShowEditStopLoss(true)}
            >
              <Ionicons name="create-outline" size={18} color="#3b82f6" />
              <Text style={styles.editStopLossText}>Edit SL/TP</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.closePositionButton}
              onPress={handleClosePosition}
            >
              <Ionicons name="close-circle-outline" size={18} color="#ef4444" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Latest Signal Card */}
      {latestSignal ? (
        <View style={styles.signalCard}>
          <View style={styles.signalHeader}>
            <TouchableOpacity
              style={[
                styles.signalBadge,
                { backgroundColor: latestSignal.type === 'BUY' ? '#22c55e' : '#ef4444' }
              ]}
              onPress={() => setShowTradeModal(true)}
              disabled={!!existingPosition}
            >
              <Ionicons
                name={latestSignal.type === 'BUY' ? 'trending-up' : 'trending-down'}
                size={18}
                color="#fff"
              />
              <Text style={styles.signalBadgeText}>
                {existingPosition ? 'IN POSITION' : `TAP TO ${latestSignal.type}`}
              </Text>
            </TouchableOpacity>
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

      {/* Trade Execution Modal */}
      <Modal
        visible={showTradeModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowTradeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.tradeModal}>
            <View style={styles.tradeModalHeader}>
              <Text style={styles.tradeModalTitle}>Execute Trade</Text>
              <TouchableOpacity onPress={() => setShowTradeModal(false)}>
                <Ionicons name="close" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {latestSignal && (
              <>
                <View style={[
                  styles.tradeTypeBadge,
                  { backgroundColor: latestSignal.type === 'BUY' ? '#22c55e20' : '#ef444420' }
                ]}>
                  <Ionicons
                    name={latestSignal.type === 'BUY' ? 'trending-up' : 'trending-down'}
                    size={24}
                    color={latestSignal.type === 'BUY' ? '#22c55e' : '#ef4444'}
                  />
                  <Text style={[
                    styles.tradeTypeText,
                    { color: latestSignal.type === 'BUY' ? '#22c55e' : '#ef4444' }
                  ]}>
                    {latestSignal.type} {symbol}
                  </Text>
                </View>

                <View style={styles.tradeDetails}>
                  <View style={styles.tradeDetailRow}>
                    <Text style={styles.tradeDetailLabel}>Entry Price</Text>
                    <Text style={styles.tradeDetailValue}>${latestSignal.entry.toFixed(2)}</Text>
                  </View>
                  <View style={styles.tradeDetailRow}>
                    <Text style={styles.tradeDetailLabel}>Stop Loss</Text>
                    <Text style={[styles.tradeDetailValue, { color: '#ef4444' }]}>
                      ${latestSignal.stopLoss.toFixed(2)}
                    </Text>
                  </View>
                  <View style={styles.tradeDetailRow}>
                    <Text style={styles.tradeDetailLabel}>Take Profit</Text>
                    <Text style={[styles.tradeDetailValue, { color: '#22c55e' }]}>
                      ${latestSignal.takeProfit.toFixed(2)}
                    </Text>
                  </View>
                </View>

                <View style={styles.quantitySection}>
                  <Text style={styles.quantityLabel}>Number of Shares</Text>
                  <TextInput
                    style={styles.quantityInput}
                    value={shareQuantity}
                    onChangeText={setShareQuantity}
                    keyboardType="numeric"
                    placeholder="Enter quantity"
                    placeholderTextColor="#64748b"
                  />
                  <Text style={styles.totalCost}>
                    Total Cost: ${(parseFloat(shareQuantity || '0') * latestSignal.entry).toFixed(2)}
                  </Text>
                  <Text style={styles.availableBalance}>
                    Available: ${balance.toFixed(2)}
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.executeButton,
                    { backgroundColor: latestSignal.type === 'BUY' ? '#22c55e' : '#ef4444' }
                  ]}
                  onPress={handleExecuteTrade}
                >
                  <Ionicons
                    name={latestSignal.type === 'BUY' ? 'arrow-up-circle' : 'arrow-down-circle'}
                    size={20}
                    color="#fff"
                  />
                  <Text style={styles.executeButtonText}>
                    Execute {latestSignal.type} Order
                  </Text>
                </TouchableOpacity>

                <Text style={styles.paperTradingNote}>
                  This is paper trading - no real money involved
                </Text>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Sell Shares Modal */}
      <Modal
        visible={showSellModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowSellModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.tradeModal}>
            <View style={styles.tradeModalHeader}>
              <Text style={styles.tradeModalTitle}>Sell Shares</Text>
              <TouchableOpacity onPress={() => setShowSellModal(false)}>
                <Ionicons name="close" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {existingPosition && (
              <>
                <View style={[styles.tradeTypeBadge, { backgroundColor: '#ef444420' }]}>
                  <Ionicons name="trending-down" size={24} color="#ef4444" />
                  <Text style={[styles.tradeTypeText, { color: '#ef4444' }]}>
                    SELL {symbol}
                  </Text>
                </View>

                <View style={styles.tradeDetails}>
                  <View style={styles.tradeDetailRow}>
                    <Text style={styles.tradeDetailLabel}>Current Shares</Text>
                    <Text style={styles.tradeDetailValue}>{existingPosition.quantity}</Text>
                  </View>
                  <View style={styles.tradeDetailRow}>
                    <Text style={styles.tradeDetailLabel}>Entry Price</Text>
                    <Text style={styles.tradeDetailValue}>${existingPosition.entry.toFixed(2)}</Text>
                  </View>
                </View>

                <View style={styles.quantitySection}>
                  <Text style={styles.quantityLabel}>Shares to Sell</Text>
                  <TextInput
                    style={styles.quantityInput}
                    value={sellQuantity}
                    onChangeText={setSellQuantity}
                    keyboardType="numeric"
                    placeholder="Enter quantity"
                    placeholderTextColor="#64748b"
                  />
                </View>

                <View style={styles.quantitySection}>
                  <Text style={styles.quantityLabel}>Sell Price (per share)</Text>
                  <View style={styles.priceInputContainer}>
                    <Text style={styles.dollarPrefix}>$</Text>
                    <TextInput
                      style={styles.priceInput}
                      value={sellPrice}
                      onChangeText={setSellPrice}
                      keyboardType="decimal-pad"
                      placeholder="0.00"
                      placeholderTextColor="#64748b"
                    />
                  </View>
                  <Text style={styles.totalCost}>
                    Total Proceeds: ${(parseFloat(sellQuantity || '0') * parseFloat(sellPrice || '0')).toFixed(2)}
                  </Text>
                  {parseFloat(sellQuantity || '0') > 0 && parseFloat(sellPrice || '0') > 0 && (
                    <Text style={[
                      styles.profitLossPreview,
                      { color: parseFloat(sellPrice) >= existingPosition.entry ? '#22c55e' : '#ef4444' }
                    ]}>
                      P&L: {parseFloat(sellPrice) >= existingPosition.entry ? '+' : ''}
                      ${((parseFloat(sellPrice) - existingPosition.entry) * parseFloat(sellQuantity)).toFixed(2)}
                    </Text>
                  )}
                </View>

                <TouchableOpacity
                  style={[styles.executeButton, { backgroundColor: '#ef4444' }]}
                  onPress={handleSellShares}
                >
                  <Ionicons name="arrow-down-circle" size={20} color="#fff" />
                  <Text style={styles.executeButtonText}>
                    Sell {sellQuantity} Share{parseInt(sellQuantity) !== 1 ? 's' : ''}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.sellAllButton}
                  onPress={() => setSellQuantity(existingPosition.quantity.toString())}
                >
                  <Text style={styles.sellAllText}>Sell All ({existingPosition.quantity} shares)</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Edit Stop Loss / Take Profit Modal */}
      <Modal
        visible={showEditStopLoss}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowEditStopLoss(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.tradeModal}>
            <View style={styles.tradeModalHeader}>
              <Text style={styles.tradeModalTitle}>Edit Stop Loss / Take Profit</Text>
              <TouchableOpacity onPress={() => setShowEditStopLoss(false)}>
                <Ionicons name="close" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {existingPosition && (
              <>
                <View style={styles.tradeDetails}>
                  <View style={styles.tradeDetailRow}>
                    <Text style={styles.tradeDetailLabel}>Entry Price</Text>
                    <Text style={styles.tradeDetailValue}>${existingPosition.entry.toFixed(2)}</Text>
                  </View>
                </View>

                <View style={styles.quantitySection}>
                  <Text style={styles.quantityLabel}>Stop Loss Price</Text>
                  <View style={styles.priceInputContainer}>
                    <Text style={styles.dollarPrefix}>$</Text>
                    <TextInput
                      style={styles.priceInput}
                      value={newStopLoss}
                      onChangeText={setNewStopLoss}
                      keyboardType="decimal-pad"
                      placeholder="0.00"
                      placeholderTextColor="#64748b"
                    />
                  </View>
                  <Text style={styles.riskAmount}>
                    Risk: ${Math.abs(existingPosition.entry - parseFloat(newStopLoss || '0')).toFixed(2)} per share
                  </Text>
                </View>

                <View style={styles.quantitySection}>
                  <Text style={styles.quantityLabel}>Take Profit Price</Text>
                  <View style={styles.priceInputContainer}>
                    <Text style={styles.dollarPrefix}>$</Text>
                    <TextInput
                      style={styles.priceInput}
                      value={newTakeProfit}
                      onChangeText={setNewTakeProfit}
                      keyboardType="decimal-pad"
                      placeholder="0.00"
                      placeholderTextColor="#64748b"
                    />
                  </View>
                  <Text style={styles.rewardAmount}>
                    Reward: ${Math.abs(parseFloat(newTakeProfit || '0') - existingPosition.entry).toFixed(2)} per share
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.executeButton, { backgroundColor: '#3b82f6' }]}
                  onPress={handleUpdateStopLoss}
                >
                  <Ionicons name="checkmark-circle" size={20} color="#fff" />
                  <Text style={styles.executeButtonText}>Update Position</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Manual Buy Modal */}
      <Modal
        visible={showManualBuyModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowManualBuyModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.tradeModal}>
            <View style={styles.tradeModalHeader}>
              <Text style={styles.tradeModalTitle}>Buy {symbol}</Text>
              <TouchableOpacity onPress={() => setShowManualBuyModal(false)}>
                <Ionicons name="close" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <View style={[styles.tradeTypeBadge, { backgroundColor: '#22c55e20' }]}>
              <Ionicons name="trending-up" size={24} color="#22c55e" />
              <Text style={[styles.tradeTypeText, { color: '#22c55e' }]}>
                BUY {symbol}
              </Text>
            </View>

            <View style={styles.quantitySection}>
              <Text style={styles.quantityLabel}>Buy Price (per share)</Text>
              <View style={styles.priceInputContainer}>
                <Text style={styles.dollarPrefix}>$</Text>
                {loadingPrice ? (
                  <View style={styles.priceLoadingContainer}>
                    <ActivityIndicator size="small" color="#22c55e" />
                    <Text style={styles.priceLoadingText}>Fetching price...</Text>
                  </View>
                ) : (
                  <TextInput
                    style={styles.priceInput}
                    value={manualBuyPrice}
                    onChangeText={setManualBuyPrice}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor="#64748b"
                  />
                )}
              </View>
            </View>

            <View style={styles.quantitySection}>
              <Text style={styles.quantityLabel}>Number of Shares</Text>
              <TextInput
                style={styles.quantityInput}
                value={manualBuyQuantity}
                onChangeText={setManualBuyQuantity}
                keyboardType="numeric"
                placeholder="Enter quantity"
                placeholderTextColor="#64748b"
              />
              <Text style={styles.totalCost}>
                Total Cost: ${(parseFloat(manualBuyQuantity || '0') * parseFloat(manualBuyPrice || '0')).toFixed(2)}
              </Text>
              <Text style={styles.availableBalance}>
                Available: ${balance.toFixed(2)}
              </Text>
            </View>

            <View style={styles.quantitySection}>
              <Text style={styles.quantityLabel}>Stop Loss Price <Text style={styles.optionalLabel}>(Optional)</Text></Text>
              <View style={styles.priceInputContainer}>
                <Text style={styles.dollarPrefix}>$</Text>
                <TextInput
                  style={styles.priceInput}
                  value={manualStopLoss}
                  onChangeText={setManualStopLoss}
                  keyboardType="decimal-pad"
                  placeholder="Leave blank if not needed"
                  placeholderTextColor="#64748b"
                />
              </View>
            </View>

            <View style={styles.quantitySection}>
              <Text style={styles.quantityLabel}>Take Profit Price <Text style={styles.optionalLabel}>(Optional)</Text></Text>
              <View style={styles.priceInputContainer}>
                <Text style={styles.dollarPrefix}>$</Text>
                <TextInput
                  style={styles.priceInput}
                  value={manualTakeProfit}
                  onChangeText={setManualTakeProfit}
                  keyboardType="decimal-pad"
                  placeholder="Leave blank if not needed"
                  placeholderTextColor="#64748b"
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.executeButton, { backgroundColor: '#22c55e' }]}
              onPress={handleManualBuy}
            >
              <Ionicons name="arrow-up-circle" size={20} color="#fff" />
              <Text style={styles.executeButtonText}>Execute Buy Order</Text>
            </TouchableOpacity>

            <Text style={styles.paperTradingNote}>
              This is paper trading - no real money involved
            </Text>
          </View>
        </View>
      </Modal>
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
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  buyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#22c55e',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  buyButtonText: {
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
  analyzeFeedback: {
    color: '#22c55e',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  tradeModal: {
    backgroundColor: '#1e293b',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  tradeModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  tradeModalTitle: {
    color: '#f1f5f9',
    fontSize: 20,
    fontWeight: 'bold',
  },
  tradeTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  tradeTypeText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  tradeDetails: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  tradeDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  tradeDetailLabel: {
    color: '#64748b',
    fontSize: 14,
  },
  tradeDetailValue: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: '600',
  },
  quantitySection: {
    marginBottom: 20,
  },
  quantityLabel: {
    color: '#64748b',
    fontSize: 12,
    marginBottom: 8,
  },
  quantityInput: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 16,
    color: '#f1f5f9',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  totalCost: {
    color: '#f1f5f9',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 12,
  },
  availableBalance: {
    color: '#64748b',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
  executeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  executeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  paperTradingNote: {
    color: '#64748b',
    fontSize: 11,
    textAlign: 'center',
  },
  // Position Card Styles
  positionCard: {
    backgroundColor: '#1e293b',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
  },
  positionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  positionTitle: {
    color: '#f1f5f9',
    fontSize: 18,
    fontWeight: 'bold',
  },
  positionTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  positionTypeText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  positionDetails: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  positionDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  positionDetailLabel: {
    color: '#64748b',
    fontSize: 14,
  },
  positionDetailValue: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: '600',
  },
  positionActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sellButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ef4444',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    flex: 1,
    marginRight: 8,
    justifyContent: 'center',
  },
  sellButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  editStopLossButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3b82f620',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    marginRight: 8,
  },
  editStopLossText: {
    color: '#3b82f6',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  closePositionButton: {
    backgroundColor: '#ef444420',
    padding: 10,
    borderRadius: 8,
  },
  // Sell Modal Styles
  priceInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 8,
    paddingHorizontal: 16,
  },
  dollarPrefix: {
    color: '#22c55e',
    fontSize: 18,
    fontWeight: '600',
  },
  priceInput: {
    flex: 1,
    color: '#f1f5f9',
    fontSize: 18,
    fontWeight: '600',
    paddingVertical: 16,
    marginLeft: 4,
  },
  profitLossPreview: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
  },
  sellAllButton: {
    padding: 12,
    alignItems: 'center',
  },
  sellAllText: {
    color: '#64748b',
    fontSize: 14,
  },
  riskAmount: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 8,
  },
  rewardAmount: {
    color: '#22c55e',
    fontSize: 12,
    marginTop: 8,
  },
  optionalLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: 'normal',
  },
  priceLoadingContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  priceLoadingText: {
    color: '#64748b',
    fontSize: 14,
    marginLeft: 8,
  },
});
