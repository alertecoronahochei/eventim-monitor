import type { NewEventAlert } from '../domain/types';

/**
 * INotifier — the single extension point for notification channels.
 *
 * To add a new channel (Telegram, email, webhook, …) in the future:
 *   1. Create src/notifications/telegramNotifier.ts implementing this interface.
 *   2. Register it in index.ts alongside the existing notifiers.
 *   No other files need to change.
 */
export interface INotifier {
  /** Human-readable name used in logs. */
  readonly name: string;
  /** Send an alert for a newly detected event. May be async. */
  notify(alert: NewEventAlert): Promise<void>;
}
