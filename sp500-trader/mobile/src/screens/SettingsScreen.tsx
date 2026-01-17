/**
 * Settings Screen
 * Configure app preferences, notifications, and view strategy info
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store';
import { SignalStrength } from '../types';

export default function SettingsScreen() {
  const {
    notificationSettings,
    setNotificationSettings,
    balance,
    updateBalance,
    clearSignals,
  } = useStore();

  const [showStrategyInfo, setShowStrategyInfo] = useState(false);
  const [isEditingBalance, setIsEditingBalance] = useState(false);
  const [balanceInput, setBalanceInput] = useState(balance.toString());

  const strengthOptions: SignalStrength[] = ['WEAK', 'MODERATE', 'STRONG'];
  const confidenceOptions = [50, 60, 70, 80];

  const handleSaveBalance = () => {
    const newBalance = parseFloat(balanceInput.replace(/,/g, ''));
    if (isNaN(newBalance) || newBalance < 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive number');
      return;
    }
    updateBalance(newBalance - balance);
    setIsEditingBalance(false);
  };

  const handleResetBalance = () => {
    Alert.alert(
      'Reset Balance',
      'Reset paper trading balance to $10,000?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          onPress: () => {
            updateBalance(10000 - balance);
            setBalanceInput('10000');
          },
          style: 'destructive'
        },
      ]
    );
  };

  const handleClearSignals = () => {
    Alert.alert(
      'Clear Signals',
      'Clear all saved signals?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          onPress: () => clearSignals(),
          style: 'destructive'
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      {/* App Mode */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>App Mode</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Self-Contained Mode</Text>
              <Text style={styles.settingDescription}>
                All analysis runs directly on your device
              </Text>
            </View>
            <View style={[styles.statusIndicator, { backgroundColor: '#22c55e' }]} />
          </View>
        </View>
      </View>

      {/* Notification Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Push Notifications</Text>
              <Text style={styles.settingDescription}>
                Receive alerts for new signals
              </Text>
            </View>
            <Switch
              value={notificationSettings.enablePush}
              onValueChange={(value) => setNotificationSettings({ enablePush: value })}
              trackColor={{ false: '#334155', true: '#22c55e80' }}
              thumbColor={notificationSettings.enablePush ? '#22c55e' : '#64748b'}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Sound</Text>
              <Text style={styles.settingDescription}>
                Play sound for notifications
              </Text>
            </View>
            <Switch
              value={notificationSettings.enableSound}
              onValueChange={(value) => setNotificationSettings({ enableSound: value })}
              trackColor={{ false: '#334155', true: '#22c55e80' }}
              thumbColor={notificationSettings.enableSound ? '#22c55e' : '#64748b'}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Vibration</Text>
              <Text style={styles.settingDescription}>
                Vibrate for notifications
              </Text>
            </View>
            <Switch
              value={notificationSettings.enableVibration}
              onValueChange={(value) => setNotificationSettings({ enableVibration: value })}
              trackColor={{ false: '#334155', true: '#22c55e80' }}
              thumbColor={notificationSettings.enableVibration ? '#22c55e' : '#64748b'}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Watchlist Only</Text>
              <Text style={styles.settingDescription}>
                Only notify for watchlist stocks
              </Text>
            </View>
            <Switch
              value={notificationSettings.watchlistOnly}
              onValueChange={(value) => setNotificationSettings({ watchlistOnly: value })}
              trackColor={{ false: '#334155', true: '#22c55e80' }}
              thumbColor={notificationSettings.watchlistOnly ? '#22c55e' : '#64748b'}
            />
          </View>
        </View>
      </View>

      {/* Signal Filters */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Signal Filters</Text>
        <View style={styles.card}>
          <View style={styles.settingBlock}>
            <Text style={styles.settingLabel}>Minimum Signal Strength</Text>
            <Text style={styles.settingDescription}>
              Only show signals at or above this strength
            </Text>
            <View style={styles.optionsRow}>
              {strengthOptions.map((strength) => (
                <TouchableOpacity
                  key={strength}
                  style={[
                    styles.optionButton,
                    notificationSettings.minSignalStrength === strength && styles.optionButtonActive
                  ]}
                  onPress={() => setNotificationSettings({ minSignalStrength: strength })}
                >
                  <Text style={[
                    styles.optionButtonText,
                    notificationSettings.minSignalStrength === strength && styles.optionButtonTextActive
                  ]}>
                    {strength}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.settingBlock}>
            <Text style={styles.settingLabel}>Minimum Confidence</Text>
            <Text style={styles.settingDescription}>
              Only show signals with confidence above this level
            </Text>
            <View style={styles.optionsRow}>
              {confidenceOptions.map((confidence) => (
                <TouchableOpacity
                  key={confidence}
                  style={[
                    styles.optionButton,
                    notificationSettings.minConfidence === confidence && styles.optionButtonActive
                  ]}
                  onPress={() => setNotificationSettings({ minConfidence: confidence })}
                >
                  <Text style={[
                    styles.optionButtonText,
                    notificationSettings.minConfidence === confidence && styles.optionButtonTextActive
                  ]}>
                    {confidence}%
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </View>

      {/* Paper Trading */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Paper Trading</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Current Balance</Text>
              {isEditingBalance ? (
                <View style={styles.balanceEditContainer}>
                  <Text style={styles.dollarSign}>$</Text>
                  <TextInput
                    style={styles.balanceInput}
                    value={balanceInput}
                    onChangeText={setBalanceInput}
                    keyboardType="numeric"
                    autoFocus
                    selectTextOnFocus
                  />
                </View>
              ) : (
                <TouchableOpacity onPress={() => {
                  setBalanceInput(balance.toString());
                  setIsEditingBalance(true);
                }}>
                  <Text style={styles.balanceValue}>${balance.toLocaleString()}</Text>
                  <Text style={styles.tapToEdit}>Tap to edit</Text>
                </TouchableOpacity>
              )}
            </View>
            {isEditingBalance ? (
              <View style={styles.balanceActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setIsEditingBalance(false)}
                >
                  <Ionicons name="close" size={20} color="#ef4444" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSaveBalance}
                >
                  <Ionicons name="checkmark" size={20} color="#22c55e" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.resetButton} onPress={handleResetBalance}>
                <Ionicons name="refresh" size={20} color="#f59e0b" />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.settingRow} onPress={handleClearSignals}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Clear All Signals</Text>
              <Text style={styles.settingDescription}>
                Remove all saved signal history
              </Text>
            </View>
            <Ionicons name="trash-outline" size={20} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Trading Strategies */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Trading Strategies</Text>
        <TouchableOpacity style={styles.card} onPress={() => setShowStrategyInfo(true)}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Strategy Documentation</Text>
              <Text style={styles.settingDescription}>
                Learn how signals are generated
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#64748b" />
          </View>
        </TouchableOpacity>
      </View>

      {/* About */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>App Name</Text>
            <Text style={styles.settingValue}>Austin & Dave's Money Printer</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Version</Text>
            <Text style={styles.settingValue}>1.0.0</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Active Strategies</Text>
            <Text style={styles.settingValue}>7</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Stocks Monitored</Text>
            <Text style={styles.settingValue}>45 S&P 500</Text>
          </View>
        </View>
      </View>

      {/* Disclaimer */}
      <View style={styles.disclaimer}>
        <Ionicons name="warning" size={20} color="#f59e0b" />
        <Text style={styles.disclaimerText}>
          This app is for educational purposes only. Trading involves significant risk.
          5% daily returns are not realistic long-term. Never trade with money you
          cannot afford to lose.
        </Text>
      </View>

      <View style={{ height: 40 }} />

      {/* Strategy Info Modal */}
      <Modal
        visible={showStrategyInfo}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowStrategyInfo(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Trading Strategies</Text>
            <TouchableOpacity onPress={() => setShowStrategyInfo(false)}>
              <Ionicons name="close" size={28} color="#f1f5f9" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Strategies */}
            <Text style={styles.infoSectionTitle}>7 Active Strategies</Text>

            <View style={styles.strategyCard}>
              <Text style={styles.strategyName}>1. VWAP Bounce</Text>
              <Text style={styles.strategyDesc}>
                BUY: Price near VWAP, above 50 EMA, RSI 40-70{'\n'}
                SELL: Price near VWAP, below 50 EMA, RSI 30-60
              </Text>
            </View>

            <View style={styles.strategyCard}>
              <Text style={styles.strategyName}>2. Opening Range Breakout (ORB)</Text>
              <Text style={styles.strategyDesc}>
                BUY: Price breaks above first 30-min high + 1.5x volume{'\n'}
                SELL: Price breaks below first 30-min low + 1.5x volume
              </Text>
            </View>

            <View style={styles.strategyCard}>
              <Text style={styles.strategyName}>3. Momentum Ignition</Text>
              <Text style={styles.strategyDesc}>
                BUY: RSI 50-70, MACD cross up, 2x volume surge{'\n'}
                SELL: RSI 30-50, MACD cross down, 2x volume surge
              </Text>
            </View>

            <View style={styles.strategyCard}>
              <Text style={styles.strategyName}>4. Mean Reversion</Text>
              <Text style={styles.strategyDesc}>
                BUY: Bollinger %B {'<'} 5%, RSI {'<'} 30, Stochastic {'<'} 20{'\n'}
                SELL: Bollinger %B {'>'} 95%, RSI {'>'} 70, Stochastic {'>'} 80
              </Text>
            </View>

            <View style={styles.strategyCard}>
              <Text style={styles.strategyName}>5. Gap and Go</Text>
              <Text style={styles.strategyDesc}>
                BUY: Gap up {'>'} 2%, price holding above open{'\n'}
                SELL: Gap down {'>'} 2%, price holding below open
              </Text>
            </View>

            <View style={styles.strategyCard}>
              <Text style={styles.strategyName}>6. EMA Crossover</Text>
              <Text style={styles.strategyDesc}>
                BUY: 9 EMA crosses above 21 EMA, price {'>'} 50 EMA{'\n'}
                SELL: 9 EMA crosses below 21 EMA, price {'<'} 50 EMA
              </Text>
            </View>

            <View style={styles.strategyCard}>
              <Text style={styles.strategyName}>7. Support/Resistance Breakout</Text>
              <Text style={styles.strategyDesc}>
                BUY: Price breaks previous day high + volume confirm{'\n'}
                SELL: Price breaks previous day low + volume confirm
              </Text>
            </View>

            {/* Risk Management */}
            <Text style={styles.infoSectionTitle}>Risk Management</Text>

            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Entry</Text>
              <Text style={styles.infoValue}>Current price when signal triggers</Text>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Stop Loss</Text>
              <Text style={styles.infoValue}>Entry ± 1.5 × ATR (volatility-based)</Text>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Take Profit</Text>
              <Text style={styles.infoValue}>Entry ± 3 × ATR (2:1 reward/risk)</Text>
            </View>

            {/* Confidence */}
            <Text style={styles.infoSectionTitle}>Confidence Score</Text>

            <View style={styles.infoCard}>
              <Text style={styles.infoValue}>
                Base: 50 points{'\n'}
                +10: RSI confirms direction{'\n'}
                +10: MACD histogram confirms{'\n'}
                +10: EMA alignment (9 vs 21){'\n'}
                +6-18: Strategy weight bonus{'\n\n'}
                STRONG: 70%+{'\n'}
                MODERATE: 55-69%{'\n'}
                WEAK: Below 55%
              </Text>
            </View>

            {/* Technical Indicators */}
            <Text style={styles.infoSectionTitle}>Technical Indicators Used</Text>

            <View style={styles.infoCard}>
              <Text style={styles.infoValue}>
                • RSI (14-period) - Momentum{'\n'}
                • MACD (12/26/9) - Trend{'\n'}
                • EMA (9, 21, 50, 200) - Moving Averages{'\n'}
                • Bollinger Bands (20, 2σ) - Volatility{'\n'}
                • VWAP - Intraday fair value{'\n'}
                • ATR (14-period) - Volatility{'\n'}
                • Stochastic (14, 3) - Overbought/Oversold
              </Text>
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>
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
  section: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  sectionTitle: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingBlock: {
    marginBottom: 4,
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: '500',
  },
  settingDescription: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 2,
  },
  settingValue: {
    color: '#94a3b8',
    fontSize: 14,
  },
  balanceValue: {
    color: '#22c55e',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 2,
  },
  tapToEdit: {
    color: '#64748b',
    fontSize: 10,
    marginTop: 2,
  },
  balanceEditContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  dollarSign: {
    color: '#22c55e',
    fontSize: 18,
    fontWeight: 'bold',
  },
  balanceInput: {
    color: '#22c55e',
    fontSize: 18,
    fontWeight: 'bold',
    minWidth: 100,
    padding: 0,
    marginLeft: 2,
  },
  balanceActions: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelButton: {
    padding: 8,
    backgroundColor: '#ef444420',
    borderRadius: 8,
  },
  saveButton: {
    padding: 8,
    backgroundColor: '#22c55e20',
    borderRadius: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 12,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  resetButton: {
    padding: 8,
  },
  optionsRow: {
    flexDirection: 'row',
    marginTop: 12,
  },
  optionButton: {
    backgroundColor: '#334155',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
  },
  optionButtonActive: {
    backgroundColor: '#22c55e',
  },
  optionButtonText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '500',
  },
  optionButtonTextActive: {
    color: '#fff',
  },
  disclaimer: {
    flexDirection: 'row',
    backgroundColor: '#422006',
    marginHorizontal: 16,
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  disclaimerText: {
    flex: 1,
    color: '#fcd34d',
    fontSize: 12,
    marginLeft: 12,
    lineHeight: 18,
  },
  // Modal styles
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
    borderBottomColor: '#334155',
  },
  modalTitle: {
    color: '#f1f5f9',
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  infoSectionTitle: {
    color: '#22c55e',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 20,
    marginBottom: 12,
  },
  strategyCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  strategyName: {
    color: '#f1f5f9',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  strategyDesc: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 20,
  },
  infoCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  infoLabel: {
    color: '#22c55e',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  infoValue: {
    color: '#94a3b8',
    fontSize: 13,
    lineHeight: 22,
  },
});
