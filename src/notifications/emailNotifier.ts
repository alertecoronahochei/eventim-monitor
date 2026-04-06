import type { INotifier } from './notifier';
import type { NewEventAlert, HockeyProduct } from '../domain/types';
import { config } from '../config/config';
import { logger } from '../utils/logger';
import * as nodemailer from 'nodemailer';

function formatProduct(p: HockeyProduct): string {
  const lines: string[] = [];
  lines.push(`  🏒 ${p.name}`);
  if (p.startDate) lines.push(`     📅 ${p.startDate}${p.startTime ? ' ' + p.startTime : ''}`);
  if (p.venue?.name) lines.push(`     📍 ${p.venue.name}${p.venue.city ? ', ' + p.venue.city : ''}`);
  if (p.priceRange) lines.push(`     💰 ${p.priceRange}`);
  if (p.link) lines.push(`     🔗 ${p.link}`);
  return lines.join('\n');
}

function buildEmailContent(alert: NewEventAlert): { subject: string; text: string } {
  if (alert.type === 'new_group') {
    const subject = `🏒 Serie nouă: ${alert.group.name}`;
    const products = alert.group.products.map(formatProduct).join('\n\n');
    const text = [
      `S-a detectat o serie nouă de hochei pe Eventim!`,
      ``,
      `Serie: ${alert.group.name}`,
      `Evenimente: ${alert.group.products.length}`,
      ``,
      products,
    ].join('\n');
    return { subject, text };
  }

  const p = alert.product!;
  const subject = `🏒 Eveniment nou: ${p.name}`;
  const text = [
    `S-a detectat un eveniment nou de hochei pe Eventim!`,
    ``,
    formatProduct(p),
  ].join('\n');
  return { subject, text };
}

function createTransporter() {
  const { smtp } = config.email;
  return nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: { user: smtp.user, pass: smtp.pass },
  });
}

function isConfigured(): boolean {
  const { smtp } = config.email;
  return !!(smtp.host && smtp.user && smtp.pass && config.email.to);
}

/**
 * Send a plain status/heartbeat email (not tied to an alert).
 */
export async function sendStatusEmail(subject: string, text: string): Promise<void> {
  if (!isConfigured()) {
    logger.debug('Status email skipped — SMTP not configured.');
    return;
  }

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: config.email.smtp.user,
      to: config.email.to,
      subject,
      text,
    });
    logger.info(`Status email sent to ${config.email.to}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error(`Status email failed: ${msg}`);
  }
}

export class EmailNotifier implements INotifier {
  readonly name = 'email';

  async notify(alert: NewEventAlert): Promise<void> {
    if (!isConfigured()) {
      logger.debug('Email notifier skipped — SMTP not configured.');
      return;
    }

    const { subject, text } = buildEmailContent(alert);
    await sendStatusEmail(subject, text);
  }
}
