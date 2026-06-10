// src/notifications/notification.service.ts
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';
import SMTPTransport from 'nodemailer/lib/smtp-transport';

// ─── Payload types ────────────────────────────────────────────────────────────
export interface WelcomeEmailPayload {
  to: string;
  firstName: string;
  username: string;
}

export interface ReservationConfirmationPayload {
  to: string;
  fullName: string;
  reservationDate: string;   // e.g. "2025-12-25"
  reservationTime: string;   // e.g. "18:30"
  guestsCount: number;
  reservationId: string;
  specialRequest?: string;
}

export interface OrderStatusPayload {
  to: string;
  firstName: string;
  orderId: string;
  status: string;
  totalPrice: number;
  items: Array<{ name: string; quantity: number; price: number }>;
}

@Injectable()
export class NotificationService implements OnModuleInit {
  private readonly logger = new Logger(NotificationService.name);
  private transporter: Transporter<SMTPTransport.SentMessageInfo>;
  private readonly from: string;
  private readonly appUrl: string;
  private isReady = false;

  constructor(private readonly config: ConfigService) {
    this.from  = config.get<string>('SMTP_FROM', '"Luna Brew" <noreply@lunabrew.uz>');
    this.appUrl = config.get<string>('APP_URL', 'https://api.lunabrew.uz');
  }

  async onModuleInit(): Promise<void> {
    try {
      this.transporter = nodemailer.createTransport({
        host:   this.config.get<string>('SMTP_HOST', 'smtp.gmail.com'),
        port:   this.config.get<number>('SMTP_PORT', 587),
        secure: this.config.get<number>('SMTP_PORT', 587) === 465,
        auth: {
          user: this.config.get<string>('SMTP_USER'),
          pass: this.config.get<string>('SMTP_PASS'),
        },
        pool: true,
        maxConnections: 5,
        maxMessages: 100,
        rateLimit: 5, // max 5 messages/second
        socketTimeout: 30_000,
        greetingTimeout: 15_000,
        connectionTimeout: 15_000,
      } as SMTPTransport.Options);

      await this.transporter.verify();
      this.isReady = true;
      this.logger.log('✅ SMTP transporter ready');
    } catch (err) {
      // Non-fatal: email is auxiliary — don't crash the app
      this.logger.warn(`⚠️  SMTP not available: ${(err as Error).message}`);
    }
  }

  // ─── Public send methods ───────────────────────────────────────────────────

  async sendWelcomeEmail(payload: WelcomeEmailPayload): Promise<void> {
    const subject = '☕ Welcome to Luna Brew!';
    const html    = this.welcomeTemplate(payload);
    await this.send(payload.to, subject, html);
  }

  async sendReservationConfirmation(
    payload: ReservationConfirmationPayload,
  ): Promise<void> {
    const subject = `✅ Reservation Confirmed — ${payload.reservationDate} ${payload.reservationTime}`;
    const html    = this.reservationTemplate(payload);
    await this.send(payload.to, subject, html);
  }

  async sendOrderStatusUpdate(payload: OrderStatusPayload): Promise<void> {
    const subject = `📦 Order #${payload.orderId.slice(0, 8).toUpperCase()} — ${this.statusLabel(payload.status)}`;
    const html    = this.orderStatusTemplate(payload);
    await this.send(payload.to, subject, html);
  }

  // ─── Core send helper ─────────────────────────────────────────────────────

  private async send(to: string, subject: string, html: string): Promise<void> {
    if (!this.isReady) {
      this.logger.warn(`Email skipped (SMTP not ready): ${subject} → ${to}`);
      return;
    }

    try {
      const info = await this.transporter.sendMail({
        from:    this.from,
        to,
        subject,
        html,
        text: this.htmlToText(html),
      });
      this.logger.log(`Email sent: ${subject} → ${to} [${info.messageId}]`);
    } catch (err) {
      // Log but never throw — email failure should not break business logic
      this.logger.error(
        `Failed to send "${subject}" to ${to}: ${(err as Error).message}`,
        (err as Error).stack,
      );
    }
  }

  // ─── Email Templates ──────────────────────────────────────────────────────

  private welcomeTemplate({ firstName, username }: WelcomeEmailPayload): string {
    return this.layout(`
      <h1 style="color:#6B4423;margin:0 0 16px">Welcome, ${this.escape(firstName)}! ☕</h1>
      <p style="font-size:16px;line-height:1.6;color:#444;">
        Thank you for joining <strong>Luna Brew</strong>. Your account has been
        created successfully.
      </p>
      <table style="margin:24px 0;background:#fdf6ee;border-radius:8px;padding:16px;width:100%">
        <tr><td style="color:#888;font-size:13px">Username</td></tr>
        <tr><td style="font-size:16px;font-weight:600;color:#333">@${this.escape(username)}</td></tr>
      </table>
      <p style="font-size:15px;color:#444;line-height:1.6;">
        You can now explore our menu, make reservations, and place orders online.
      </p>
      <div style="text-align:center;margin:32px 0;">
        <a href="${this.appUrl}"
           style="background:#6B4423;color:#fff;text-decoration:none;padding:14px 32px;border-radius:6px;font-size:15px;font-weight:600;display:inline-block;">
          Explore the Menu
        </a>
      </div>
      <p style="font-size:13px;color:#999;margin-top:24px;">
        If you did not create this account, please ignore this email.
      </p>
    `);
  }

  private reservationTemplate(p: ReservationConfirmationPayload): string {
    const specialReq = p.specialRequest
      ? `<tr>
           <td style="color:#888;font-size:13px;padding-top:12px">Special Request</td>
         </tr>
         <tr>
           <td style="font-size:15px;color:#333">${this.escape(p.specialRequest)}</td>
         </tr>`
      : '';

    return this.layout(`
      <h1 style="color:#6B4423;margin:0 0 8px">Reservation Confirmed ✅</h1>
      <p style="font-size:16px;color:#444;line-height:1.6;margin:0 0 24px">
        Dear <strong>${this.escape(p.fullName)}</strong>, your table has been reserved.
        See you soon!
      </p>
      <table style="background:#fdf6ee;border-radius:8px;padding:20px;width:100%;border-spacing:0">
        <tr>
          <td style="color:#888;font-size:13px">Date &amp; Time</td>
          <td style="color:#888;font-size:13px">Guests</td>
        </tr>
        <tr>
          <td style="font-size:18px;font-weight:700;color:#6B4423;padding-bottom:12px">
            ${this.escape(p.reservationDate)} at ${this.escape(p.reservationTime)}
          </td>
          <td style="font-size:18px;font-weight:700;color:#6B4423;padding-bottom:12px">
            ${p.guestsCount}
          </td>
        </tr>
        <tr>
          <td colspan="2" style="color:#888;font-size:13px;padding-top:4px">
            Reservation ID
          </td>
        </tr>
        <tr>
          <td colspan="2" style="font-family:monospace;font-size:13px;color:#555;padding-bottom:4px">
            ${this.escape(p.reservationId)}
          </td>
        </tr>
        ${specialReq}
      </table>
      <p style="font-size:14px;color:#666;margin-top:24px;line-height:1.6;">
        📍 <strong>Luna Brew</strong> — please arrive 5 minutes early.<br>
        To cancel or modify your reservation, contact us at least 2 hours in advance.
      </p>
    `);
  }

  private orderStatusTemplate(p: OrderStatusPayload): string {
    const itemRows = p.items.map(
      (item) => `
        <tr>
          <td style="padding:8px 0;color:#333;border-bottom:1px solid #f0e8df;">
            ${this.escape(item.name)}
          </td>
          <td style="padding:8px 0;text-align:center;color:#666;border-bottom:1px solid #f0e8df;">
            ×${item.quantity}
          </td>
          <td style="padding:8px 0;text-align:right;font-weight:600;color:#333;border-bottom:1px solid #f0e8df;">
            $${item.price.toFixed(2)}
          </td>
        </tr>`,
    ).join('');

    const statusColor = this.statusColor(p.status);
    const statusLabel = this.statusLabel(p.status);

    return this.layout(`
      <h1 style="color:#6B4423;margin:0 0 8px">Order Update 📦</h1>
      <p style="font-size:16px;color:#444;line-height:1.6;margin:0 0 20px">
        Hi <strong>${this.escape(p.firstName)}</strong>, here's an update on your order.
      </p>

      <div style="background:#fdf6ee;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
        <div style="font-size:13px;color:#888;margin-bottom:4px">Order Status</div>
        <div style="display:inline-block;background:${statusColor.bg};color:${statusColor.text};
             padding:6px 14px;border-radius:20px;font-size:14px;font-weight:600;margin-bottom:8px;">
          ${statusLabel}
        </div>
        <div style="font-size:12px;color:#999;font-family:monospace">
          Order ID: ${this.escape(p.orderId)}
        </div>
      </div>

      <table style="width:100%;border-spacing:0">
        <thead>
          <tr style="font-size:13px;color:#888;">
            <th style="text-align:left;padding-bottom:8px">Item</th>
            <th style="text-align:center;padding-bottom:8px">Qty</th>
            <th style="text-align:right;padding-bottom:8px">Price</th>
          </tr>
        </thead>
        <tbody>
          ${itemRows}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="2" style="padding-top:12px;font-weight:700;font-size:15px;color:#333">Total</td>
            <td style="padding-top:12px;text-align:right;font-weight:700;font-size:16px;color:#6B4423">
              $${p.totalPrice.toFixed(2)}
            </td>
          </tr>
        </tfoot>
      </table>

      <p style="font-size:13px;color:#999;margin-top:28px;text-align:center;">
        Thank you for choosing Luna Brew ☕
      </p>
    `);
  }

  // ─── Layout wrapper ───────────────────────────────────────────────────────

  private layout(content: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>Luna Brew</title>
</head>
<body style="margin:0;padding:0;background:#f5f0eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f0eb;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0"
               style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:#6B4423;padding:28px 40px;text-align:center;">
              <h2 style="margin:0;color:#ffffff;font-size:22px;letter-spacing:1px;">
                ☕ Luna Brew
              </h2>
              <p style="margin:4px 0 0;color:#d4b896;font-size:13px;">
                lunabrew.uz
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:36px 40px;">
              ${content}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#fdf6ee;padding:20px 40px;text-align:center;border-top:1px solid #ede3d8;">
              <p style="margin:0;font-size:12px;color:#999;">
                © ${new Date().getFullYear()} Luna Brew. All rights reserved.<br>
                This email was sent to you because you have an account with us.<br>
                <a href="${this.appUrl}" style="color:#6B4423;text-decoration:none;">Visit our website</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  // ─── Utilities ────────────────────────────────────────────────────────────

  private escape(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  private htmlToText(html: string): string {
    return html
      .replace(/<style[^>]*>.*?<\/style>/gis, '')
      .replace(/<script[^>]*>.*?<\/script>/gis, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  private statusLabel(status: string): string {
    const labels: Record<string, string> = {
      PENDING:   '⏳ Pending',
      ACCEPTED:  '✅ Accepted',
      PREPARING: '👨‍🍳 Preparing',
      READY:     '🔔 Ready for Pickup',
      DELIVERED: '🎉 Delivered',
      CANCELLED: '❌ Cancelled',
    };
    return labels[status] ?? status;
  }

  private statusColor(status: string): { bg: string; text: string } {
    const colors: Record<string, { bg: string; text: string }> = {
      PENDING:   { bg: '#FFF3CD', text: '#856404' },
      ACCEPTED:  { bg: '#D1ECF1', text: '#0C5460' },
      PREPARING: { bg: '#D4EDDA', text: '#155724' },
      READY:     { bg: '#CCE5FF', text: '#004085' },
      DELIVERED: { bg: '#D4EDDA', text: '#155724' },
      CANCELLED: { bg: '#F8D7DA', text: '#721C24' },
    };
    return colors[status] ?? { bg: '#e9ecef', text: '#495057' };
  }
}
