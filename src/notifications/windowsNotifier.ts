import type { INotifier } from './notifier';
import type { NewEventAlert } from '../domain/types';
import { config } from '../config/config';
import { logger } from '../utils/logger';

/**
 * Windows desktop toast notification via node-notifier.
 *
 * Falls back gracefully if node-notifier is unavailable or the toast fails —
 * the console notifier always runs alongside this, so nothing is lost.
 */
export class WindowsNotifier implements INotifier {
  readonly name = 'windows-toast';

  async notify(alert: NewEventAlert): Promise<void> {
    // Use require so we get the CJS module object directly (not a wrapped ESM default).
    let notifier: typeof import('node-notifier');
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      notifier = require('node-notifier') as typeof import('node-notifier');
    } catch {
      logger.warn('node-notifier is not installed. Windows toast skipped.');
      return;
    }

    const isNewGroup = alert.type === 'new_group';
    const title = isNewGroup
      ? `New Hockey Series: ${alert.group.name}`
      : `New Hockey Event!`;

    const product = isNewGroup ? alert.group.products[0] : alert.product;
    const messageParts: string[] = [];

    if (isNewGroup) {
      messageParts.push(`${alert.group.products.length} event(s) available`);
    } else if (product) {
      messageParts.push(product.name);
    }

    if (product?.startDate) {
      messageParts.push(product.startDate);
    }
    if (product?.venue?.city) {
      messageParts.push(product.venue.city);
    }

    const message = messageParts.join(' · ') || 'Check Eventim for details';

    await new Promise<void>((resolve) => {
      notifier.notify(
        {
          title,
          message,
          sound: config.notifications.sound,
          wait: false,
          appID: 'Eventim Monitor',
        },
        (err: Error | null) => {
          if (err) {
            logger.warn(`Windows toast notification failed: ${err.message}`);
          }
          resolve();
        },
      );
    });
  }
}
