/**
 * Multi-Channel Notification Service
 *
 * Supports:
 * - Push Notifications (web & mobile)
 * - SMS (via Twilio)
 * - Email (via SMTP/Nodemailer)
 * - In-App real-time (via Socket.io)
 *
 * For a 5% daily target, INSTANT notifications are crucial
 * - Every second matters in day trading
 * - Must be reliable and fast
 */

import nodemailer from 'nodemailer';
import webpush from 'web-push';
import { TradingSignal } from '../strategies/trading-strategies';

export interface NotificationConfig {
  // Twilio for SMS
  twilioAccountSid?: string;
  twilioAuthToken?: string;
  twilioPhoneNumber?: string;
  userPhoneNumber?: string;

  // Email
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  notificationEmail?: string;

  // Push Notifications
  vapidPublicKey?: string;
  vapidPrivateKey?: string;
  vapidEmail?: string;

  // Settings
  enableSms: boolean;
  enableEmail: boolean;
  enablePush: boolean;
  enableSound: boolean;
  minSignalStrength: 'WEAK' | 'MODERATE' | 'STRONG';
  minConfidence: number;
}

export interface PushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export class NotificationService {
  private config: NotificationConfig;
  private emailTransporter: nodemailer.Transporter | null = null;
  private twilioClient: any = null;
  private pushSubscriptions: Map<string, PushSubscription> = new Map();
  private realtimeListeners: Set<(signal: TradingSignal) => void> = new Set();
  private notificationHistory: TradingSignal[] = [];
  private rateLimiter: Map<string, number> = new Map();

  constructor(config: NotificationConfig) {
    this.config = config;
    this.initialize();
  }

  private async initialize(): Promise<void> {
    // Setup Email
    if (this.config.enableEmail && this.config.smtpHost) {
      this.emailTransporter = nodemailer.createTransport({
        host: this.config.smtpHost,
        port: this.config.smtpPort || 587,
        secure: this.config.smtpPort === 465,
        auth: {
          user: this.config.smtpUser,
          pass: this.config.smtpPass,
        },
      });
    }

    // Setup Twilio SMS
    if (this.config.enableSms && this.config.twilioAccountSid) {
      try {
        const twilio = require('twilio');
        this.twilioClient = twilio(
          this.config.twilioAccountSid,
          this.config.twilioAuthToken
        );
      } catch (error) {
        console.error('Failed to initialize Twilio:', error);
      }
    }

    // Setup Web Push
    if (this.config.enablePush && this.config.vapidPublicKey) {
      webpush.setVapidDetails(
        this.config.vapidEmail || 'mailto:admin@example.com',
        this.config.vapidPublicKey,
        this.config.vapidPrivateKey || ''
      );
    }
  }

  /**
   * Send trading signal notification through all channels
   */
  async sendSignalNotification(signal: TradingSignal): Promise<void> {
    // Check if signal meets minimum criteria
    if (!this.shouldNotify(signal)) {
      return;
    }

    // Rate limiting - max 1 notification per symbol per 2 minutes
    const rateLimitKey = `${signal.symbol}-${signal.type}`;
    const lastNotification = this.rateLimiter.get(rateLimitKey);
    if (lastNotification && Date.now() - lastNotification < 120000) {
      console.log(`Rate limited: ${rateLimitKey}`);
      return;
    }
    this.rateLimiter.set(rateLimitKey, Date.now());

    // Store in history
    this.notificationHistory.push(signal);
    if (this.notificationHistory.length > 100) {
      this.notificationHistory.shift();
    }

    // Notify all realtime listeners (Socket.io clients)
    this.notifyRealtimeListeners(signal);

    // Send notifications in parallel for speed
    const promises: Promise<void>[] = [];

    if (this.config.enablePush) {
      promises.push(this.sendPushNotification(signal));
    }

    if (this.config.enableSms && signal.strength === 'STRONG') {
      // Only SMS for strong signals (to avoid costs)
      promises.push(this.sendSmsNotification(signal));
    }

    if (this.config.enableEmail) {
      promises.push(this.sendEmailNotification(signal));
    }

    await Promise.allSettled(promises);
  }

  /**
   * Check if signal should trigger notification
   */
  private shouldNotify(signal: TradingSignal): boolean {
    // Check confidence threshold
    if (signal.confidence < this.config.minConfidence) {
      return false;
    }

    // Check strength threshold
    const strengthOrder = ['WEAK', 'MODERATE', 'STRONG'];
    const minIndex = strengthOrder.indexOf(this.config.minSignalStrength);
    const signalIndex = strengthOrder.indexOf(signal.strength);

    return signalIndex >= minIndex;
  }

  /**
   * Send Push Notification
   */
  private async sendPushNotification(signal: TradingSignal): Promise<void> {
    if (!this.config.vapidPublicKey) return;

    const payload = JSON.stringify({
      title: `${signal.type} Signal: ${signal.symbol}`,
      body: this.formatSignalMessage(signal),
      icon: signal.type === 'BUY' ? '/icons/buy.png' : '/icons/sell.png',
      badge: '/icons/badge.png',
      tag: `signal-${signal.symbol}`,
      requireInteraction: true,
      data: {
        signal,
        url: `/trade/${signal.symbol}`,
      },
      actions: [
        { action: 'view', title: 'View Details' },
        { action: 'dismiss', title: 'Dismiss' },
      ],
    });

    const pushPromises = Array.from(this.pushSubscriptions.values()).map(
      async (subscription) => {
        try {
          await webpush.sendNotification(subscription, payload);
        } catch (error: any) {
          if (error.statusCode === 410) {
            // Subscription expired, remove it
            this.pushSubscriptions.delete(subscription.endpoint);
          }
          console.error('Push notification failed:', error);
        }
      }
    );

    await Promise.allSettled(pushPromises);
  }

  /**
   * Send SMS Notification via Twilio
   */
  private async sendSmsNotification(signal: TradingSignal): Promise<void> {
    if (!this.twilioClient || !this.config.userPhoneNumber) return;

    const message = this.formatSignalMessage(signal, true);

    try {
      await this.twilioClient.messages.create({
        body: message,
        from: this.config.twilioPhoneNumber,
        to: this.config.userPhoneNumber,
      });
      console.log(`SMS sent for ${signal.symbol}`);
    } catch (error) {
      console.error('SMS notification failed:', error);
    }
  }

  /**
   * Send Email Notification
   */
  private async sendEmailNotification(signal: TradingSignal): Promise<void> {
    if (!this.emailTransporter || !this.config.notificationEmail) return;

    const subject = `🚨 ${signal.type} SIGNAL: ${signal.symbol} - ${signal.strategy}`;
    const html = this.formatSignalEmail(signal);

    try {
      await this.emailTransporter.sendMail({
        from: this.config.smtpUser,
        to: this.config.notificationEmail,
        subject,
        html,
      });
      console.log(`Email sent for ${signal.symbol}`);
    } catch (error) {
      console.error('Email notification failed:', error);
    }
  }

  /**
   * Format signal for SMS (short)
   */
  private formatSignalMessage(signal: TradingSignal, short: boolean = false): string {
    if (short) {
      return `${signal.type} ${signal.symbol} @ $${signal.entry.toFixed(2)} ` +
        `SL: $${signal.stopLoss.toFixed(2)} ` +
        `TP: $${signal.target1.toFixed(2)} ` +
        `[${signal.strategy}]`;
    }

    return `${signal.type} ${signal.symbol} at $${signal.entry.toFixed(2)}\n` +
      `Strategy: ${signal.strategy}\n` +
      `Stop Loss: $${signal.stopLoss.toFixed(2)}\n` +
      `Target 1: $${signal.target1.toFixed(2)}\n` +
      `R:R Ratio: ${signal.riskRewardRatio.toFixed(1)}:1\n` +
      `Confidence: ${signal.confidence.toFixed(0)}%`;
  }

  /**
   * Format signal for Email (detailed HTML)
   */
  private formatSignalEmail(signal: TradingSignal): string {
    const bgColor = signal.type === 'BUY' ? '#22c55e' : '#ef4444';
    const textColor = signal.type === 'BUY' ? '#166534' : '#991b1b';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; }
          .header { background: ${bgColor}; color: white; padding: 20px; text-align: center; }
          .header h1 { margin: 0; font-size: 24px; }
          .content { padding: 20px; }
          .signal-type { font-size: 32px; font-weight: bold; color: ${textColor}; }
          .price { font-size: 48px; font-weight: bold; margin: 10px 0; }
          .details { background: #f9f9f9; padding: 15px; border-radius: 4px; margin: 15px 0; }
          .detail-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
          .detail-label { color: #666; }
          .detail-value { font-weight: bold; }
          .reasons { margin-top: 15px; }
          .reason { padding: 5px 10px; background: #e0f2fe; border-radius: 4px; margin: 5px 0; color: #0369a1; }
          .indicators { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 15px; }
          .indicator { background: #f3f4f6; padding: 10px; border-radius: 4px; text-align: center; }
          .indicator-label { font-size: 12px; color: #666; }
          .indicator-value { font-size: 18px; font-weight: bold; }
          .cta { text-align: center; margin-top: 20px; }
          .cta a { background: ${bgColor}; color: white; padding: 12px 24px; border-radius: 4px; text-decoration: none; font-weight: bold; }
          .footer { background: #f9f9f9; padding: 15px; text-align: center; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${signal.type} SIGNAL</h1>
            <div>${signal.strategy}</div>
          </div>

          <div class="content">
            <div class="signal-type">${signal.symbol}</div>
            <div class="price">$${signal.entry.toFixed(2)}</div>

            <div class="details">
              <div class="detail-row">
                <span class="detail-label">Entry Price</span>
                <span class="detail-value">$${signal.entry.toFixed(2)}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Stop Loss</span>
                <span class="detail-value" style="color: #ef4444;">$${signal.stopLoss.toFixed(2)}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Target 1</span>
                <span class="detail-value" style="color: #22c55e;">$${signal.target1.toFixed(2)}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Target 2</span>
                <span class="detail-value" style="color: #22c55e;">$${signal.target2.toFixed(2)}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Target 3</span>
                <span class="detail-value" style="color: #22c55e;">$${signal.target3.toFixed(2)}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Risk:Reward</span>
                <span class="detail-value">${signal.riskRewardRatio.toFixed(1)}:1</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Confidence</span>
                <span class="detail-value">${signal.confidence.toFixed(0)}%</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Strength</span>
                <span class="detail-value">${signal.strength}</span>
              </div>
            </div>

            <div class="reasons">
              <strong>Signal Reasons:</strong>
              ${signal.reasons.map(r => `<div class="reason">✓ ${r}</div>`).join('')}
            </div>

            <div class="indicators">
              <div class="indicator">
                <div class="indicator-label">RSI</div>
                <div class="indicator-value">${signal.indicators.rsi.toFixed(1)}</div>
              </div>
              <div class="indicator">
                <div class="indicator-label">VWAP</div>
                <div class="indicator-value">${signal.indicators.vwapPosition.toUpperCase()}</div>
              </div>
              <div class="indicator">
                <div class="indicator-label">Trend</div>
                <div class="indicator-value">${signal.indicators.trend.toUpperCase()}</div>
              </div>
              <div class="indicator">
                <div class="indicator-label">Volume</div>
                <div class="indicator-value">${signal.indicators.volume.toUpperCase()}</div>
              </div>
            </div>

            <div class="cta">
              <a href="#">View in App</a>
            </div>
          </div>

          <div class="footer">
            <p>SP500 Day Trader | Signal generated at ${signal.timestamp.toLocaleString()}</p>
            <p>⚠️ This is not financial advice. Always do your own research.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Register push subscription
   */
  registerPushSubscription(userId: string, subscription: PushSubscription): void {
    this.pushSubscriptions.set(userId, subscription);
  }

  /**
   * Unregister push subscription
   */
  unregisterPushSubscription(userId: string): void {
    this.pushSubscriptions.delete(userId);
  }

  /**
   * Add realtime listener (for Socket.io)
   */
  addRealtimeListener(callback: (signal: TradingSignal) => void): void {
    this.realtimeListeners.add(callback);
  }

  /**
   * Remove realtime listener
   */
  removeRealtimeListener(callback: (signal: TradingSignal) => void): void {
    this.realtimeListeners.delete(callback);
  }

  /**
   * Notify all realtime listeners
   */
  private notifyRealtimeListeners(signal: TradingSignal): void {
    for (const listener of this.realtimeListeners) {
      try {
        listener(signal);
      } catch (error) {
        console.error('Realtime listener error:', error);
      }
    }
  }

  /**
   * Get notification history
   */
  getHistory(): TradingSignal[] {
    return [...this.notificationHistory];
  }

  /**
   * Send test notification
   */
  async sendTestNotification(): Promise<void> {
    const testSignal: TradingSignal = {
      symbol: 'TEST',
      type: 'BUY',
      strength: 'STRONG',
      strategy: 'Test Signal',
      entry: 100,
      stopLoss: 98,
      target1: 103,
      target2: 105,
      target3: 108,
      riskRewardRatio: 2.5,
      confidence: 85,
      reasons: ['This is a test notification', 'All systems working'],
      timestamp: new Date(),
      indicators: {
        rsi: 55,
        macdHistogram: 0.5,
        vwapPosition: 'above',
        trend: 'bullish',
        volume: 'high',
      },
    };

    await this.sendSignalNotification(testSignal);
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<NotificationConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.initialize();
  }
}

// Singleton
let notificationServiceInstance: NotificationService | null = null;

export function getNotificationService(config?: NotificationConfig): NotificationService {
  if (!notificationServiceInstance && config) {
    notificationServiceInstance = new NotificationService(config);
  }
  return notificationServiceInstance!;
}
