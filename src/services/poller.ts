import { fetchProductGroups } from '../clients/eventimClient';
import { mapApiResponse } from '../domain/mapper';
import { filterHockeyGroups } from './matcher';
import { detectChanges } from './changeDetector';
import { loadState, saveState } from '../persistence/stateRepository';
import { logger } from '../utils/logger';
import { config } from '../config/config';
import { sendStatusEmail } from '../notifications/emailNotifier';
import type { INotifier } from '../notifications/notifier';
import type { SeenState } from '../domain/types';

/**
 * Runs one complete poll cycle:
 *   fetch → map → filter → diff → notify → persist
 *
 * Returns the number of new alerts fired.
 */
export async function runOnce(notifiers: INotifier[]): Promise<number> {
  logger.info('Polling Eventim…');

  let rawResponse: unknown;
  try {
    rawResponse = await fetchProductGroups();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error(`Poll failed: ${msg}`);
    return 0;
  }

  const allGroups = mapApiResponse(rawResponse);
  logger.debug(`Mapped ${allGroups.length} product group(s) from API`);

  const hockeyGroups = filterHockeyGroups(allGroups);
  logger.info(`Found ${hockeyGroups.length} hockey group(s) matching criteria`);

  const state: SeenState = loadState();
  const { alerts, nextState } = detectChanges(hockeyGroups, state);

  if (alerts.length === 0) {
    logger.info('No new events detected.');
  } else {
    logger.info(`${alerts.length} new alert(s) detected!`);
  }

  // Fire all notifiers for each alert.
  for (const alert of alerts) {
    for (const notifier of notifiers) {
      try {
        await notifier.notify(alert);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        logger.error(`Notifier "${notifier.name}" threw: ${msg}`);
      }
    }
  }

  saveState(nextState);
  return alerts.length;
}

/**
 * Starts the watch loop — polls on the configured interval until the process
 * is interrupted (SIGINT / SIGTERM).
 */
export async function startWatcher(notifiers: INotifier[]): Promise<void> {
  const intervalMs = config.polling.intervalMs;
  const intervalMin = (intervalMs / 60_000).toFixed(1);

  logger.info(`Watcher started. Polling every ${intervalMin} minute(s).`);
  logger.info('Press Ctrl+C to stop.\n');

  // Notify that the watcher has started.
  await sendStatusEmail(
    '✅ Eventim Monitor — pornit',
    `Monitorul a pornit și ascultă pentru evenimente noi.\n\nInterval polling: ${intervalMin} minute\nHeartbeat la fiecare: ${(config.email.heartbeatIntervalMs / 60_000).toFixed(0)} minute`,
  );

  // Run immediately on start, then on interval.
  await runOnce(notifiers);

  const pollTimer = setInterval(async () => {
    await runOnce(notifiers);
  }, intervalMs);

  // Heartbeat email at configured interval (default 30 min).
  const heartbeatTimer = setInterval(async () => {
    await sendStatusEmail(
      '💓 Eventim Monitor — încă activ',
      `Monitorul rulează normal.\nUltima verificare: ${new Date().toISOString()}`,
    );
  }, config.email.heartbeatIntervalMs);

  // Graceful shutdown.
  const shutdown = () => {
    logger.info('Shutting down watcher…');
    clearInterval(pollTimer);
    clearInterval(heartbeatTimer);
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
