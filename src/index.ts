import { config } from './config/config';
import { logger } from './utils/logger';
import { ConsoleNotifier } from './notifications/consoleNotifier';
import { WindowsNotifier } from './notifications/windowsNotifier';
import { SoundNotifier } from './notifications/soundNotifier';
import { EmailNotifier } from './notifications/emailNotifier';
import { startWatcher, runOnce } from './services/poller';
import { clearState } from './persistence/stateRepository';
import type { INotifier } from './notifications/notifier';

// ─── Startup banner ───────────────────────────────────────────────────────────

function printConfig(): void {
  const { api, polling, matching, persistence } = config;
  logger.info('╔══════════════════════════════════════════════════════════╗');
  logger.info('║          Eventim Monitor — CSM Corona Brașov Hochei     ║');
  logger.info('╚══════════════════════════════════════════════════════════╝');
  logger.info(`  Search term    : ${api.searchTerm}`);
  logger.info(`  Language       : ${api.language}`);
  logger.info(`  Retail partner : ${api.retailPartner}`);
  logger.info(`  Hockey keywords: ${matching.hockeyKeywords.join(', ')}`);
  logger.info(`  Team keyword   : ${matching.teamKeyword}`);
  logger.info(`  Poll interval  : ${(polling.intervalMs / 60_000).toFixed(1)} min`);
  logger.info(`  State file     : ${persistence.stateFilePath}`);
  logger.info('');
}

// ─── Notifier registry ────────────────────────────────────────────────────────
// Add future channels here (Telegram, email, webhook, …).

function buildNotifiers(): INotifier[] {
  return [
    new ConsoleNotifier(),
    new WindowsNotifier(),
    new SoundNotifier(),
    new EmailNotifier(),
    // new TelegramNotifier(),  ← add future channels here
  ];
}

// ─── CLI ──────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const mode = process.argv[2] ?? 'watch';

  printConfig();

  if (mode === 'clear-state') {
    clearState();
    logger.info('Done.');
    return;
  }

  const notifiers = buildNotifiers();

  if (mode === 'check') {
    logger.info('Running one-time check…');
    const count = await runOnce(notifiers);
    logger.info(`Check complete. ${count} new alert(s) fired.`);
    return;
  }

  if (mode === 'watch') {
    await startWatcher(notifiers);
    return;
  }

  logger.error(`Unknown mode: "${mode}". Valid modes: watch | check | clear-state`);
  process.exit(1);
}

main().catch((err) => {
  logger.error('Fatal error', err instanceof Error ? err.message : err);
  process.exit(1);
});
