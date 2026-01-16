/**
 * Settings Screen
 * Configure app preferences and notifications
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store';
import { connectToServer, disconnectFromServer } from '../services/socket';
import { SignalStrength } from '../types';

export default function SettingsScreen() {
  const {
    notificationSettings,
    setNotificationSettings,
    serverUrl,
    setServerUrl,
    isConnected,
    balance,
  } = useStore();

  const [editingServer, setEditingServer] = useState(false);
  const [tempServerUrl, setTempServerUrl] = useState(serverUrl);

  const handleSaveServer = () => {
    setServerUrl(tempServerUrl);
    disconnectFromServer();
    connectToServer(tempServerUrl);
    setEditingServer(false);
  };

  const strengthOptions: SignalStrength[] = ['WEAK', 'MODERATE', 'STRONG'];
  const confidenceOptions = [50, 60, 70, 80];

  return (
    <ScrollView style={styles.container}>
      {/* Connection Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Connection</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Server Status</Text>
              <Text style={styles.settingValue}>
                {isConnected ? 'Connected' : 'Disconnected'}
              </Text>
            </View>
            <View style={[
              styles.statusIndicator,
              { backgroundColor: isConnected ? '#22c55e' : '#ef4444' }
            ]} />
          </View>

          <View style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Server URL</Text>
              {editingServer ? (
                <TextInput
                  style={styles.serverInput}
                  value={tempServerUrl}
                  onChangeText={setTempServerUrl}
                  placeholder="http://localhost:3000"
                  placeholderTextColor="#64748b"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              ) : (
                <Text style={styles.settingValue}>{serverUrl}</Text>
              )}
            </View>
            {editingServer ? (
              <View style={styles.editActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    setEditingServer(false);
                    setTempServerUrl(serverUrl);
                  }}
                >
                  <Ionicons name="close" size={20} color="#ef4444" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSaveServer}
                >
                  <Ionicons name="checkmark" size={20} color="#22c55e" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity onPress={() => setEditingServer(true)}>
                <Ionicons name="pencil" size={20} color="#64748b" />
              </TouchableOpacity>
            )}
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
                Receive instant alerts for new signals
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
              <Text style={styles.balanceValue}>${balance.toLocaleString()}</Text>
            </View>
            <TouchableOpacity
              style={styles.resetButton}
              onPress={() => {
                Alert.alert(
                  'Reset Balance',
                  'Reset paper trading balance to $10,000?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Reset', onPress: () => {} },
                  ]
                );
              }}
            >
              <Ionicons name="refresh" size={20} color="#f59e0b" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* About */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Version</Text>
            <Text style={styles.settingValue}>1.0.0</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Strategies</Text>
            <Text style={styles.settingValue}>7 Active</Text>
          </View>
        </View>
      </View>

      {/* Disclaimer */}
      <View style={styles.disclaimer}>
        <Ionicons name="information-circle" size={20} color="#f59e0b" />
        <Text style={styles.disclaimerText}>
          This app is for educational purposes only. Trading involves significant risk.
          5% daily returns are not realistic long-term. Never trade with money you
          cannot afford to lose.
        </Text>
      </View>

      <View style={{ height: 40 }} />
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
    marginTop: 2,
  },
  balanceValue: {
    color: '#22c55e',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 2,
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
  serverInput: {
    color: '#f1f5f9',
    fontSize: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
    paddingVertical: 4,
    marginTop: 4,
    minWidth: 200,
  },
  editActions: {
    flexDirection: 'row',
  },
  cancelButton: {
    padding: 8,
    marginRight: 8,
  },
  saveButton: {
    padding: 8,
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
});
