import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config();

function getEnvInt(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const parsed = parseInt(raw, 10);
  return isNaN(parsed) ? fallback : parsed;
}

function getEnvList(key: string, fallback: string[]): string[] {
  const raw = process.env[key];
  if (!raw) return fallback;
  return raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
}

export const config = {
  polling: {
    // How often to hit the API (milliseconds). Default: 5 minutes.
    intervalMs: getEnvInt('POLL_INTERVAL_MS', 30 * 1000),
    // How many times to retry a failed request before giving up on that cycle.
    maxRetries: getEnvInt('MAX_RETRIES', 3),
    // Delay between retries (milliseconds).
    retryDelayMs: getEnvInt('RETRY_DELAY_MS', 5_000),
    // HTTP request timeout (milliseconds).
    requestTimeoutMs: getEnvInt('REQUEST_TIMEOUT_MS', 15_000),
  },

  api: {
    searchTerm: process.env.SEARCH_TERM ?? 'corona brasov',
    language: process.env.LANGUAGE ?? 'ro',
    retailPartner: process.env.RETAIL_PARTNER ?? 'ROF',
    webId: process.env.WEB_ID ?? 'web__eventim-rou',
    sort: process.env.SORT ?? 'Recommendation',
    tags: process.env.TAGS ?? 'DISABLE_FBS',
  },

  matching: {
    // Any of these keywords in the product/group name triggers a match.
    hockeyKeywords: getEnvList('MATCH_KEYWORDS', ['hochei', 'hockey']),
    // This keyword must also appear (case-insensitive) to confirm it's the right team.
    teamKeyword: (process.env.TEAM_KEYWORD ?? 'corona').toLowerCase(),
  },

  persistence: {
    stateFilePath: process.env.STATE_FILE_PATH
      ? path.resolve(process.env.STATE_FILE_PATH)
      : path.join(process.cwd(), 'state.json'),
  },

  notifications: {
    // Sound on Windows toast notification.
    sound: process.env.NOTIFY_SOUND !== 'false',
  },

  email: {
    smtp: {
      host: process.env.SMTP_HOST ?? '',
      port: getEnvInt('SMTP_PORT', 587),
      secure: process.env.SMTP_SECURE === 'true',
      user: process.env.SMTP_USER ?? '',
      pass: process.env.SMTP_PASS ?? '',
    },
    to: process.env.EMAIL_TO ?? '',
    heartbeatIntervalMs: getEnvInt('EMAIL_HEARTBEAT_INTERVAL_MS', 30 * 60_000),
  },
} as const;

export type Config = typeof config;
