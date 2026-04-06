import * as fs from 'fs';
import * as path from 'path';
import { config } from '../config/config';
import { logger } from '../utils/logger';
import type { SeenState } from '../domain/types';

const EMPTY_STATE: SeenState = {
  seenGroupIds: [],
  seenProductIds: [],
  lastChecked: '',
};

function filePath(): string {
  return config.persistence.stateFilePath;
}

function ensureDir(p: string): void {
  const dir = path.dirname(p);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function loadState(): SeenState {
  const fp = filePath();
  if (!fs.existsSync(fp)) {
    logger.info(`State file not found at ${fp}. Starting with empty state.`);
    return { ...EMPTY_STATE };
  }

  try {
    const raw = fs.readFileSync(fp, 'utf8');
    const parsed = JSON.parse(raw) as Partial<SeenState>;

    return {
      seenGroupIds: Array.isArray(parsed.seenGroupIds) ? parsed.seenGroupIds : [],
      seenProductIds: Array.isArray(parsed.seenProductIds) ? parsed.seenProductIds : [],
      lastChecked: typeof parsed.lastChecked === 'string' ? parsed.lastChecked : '',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn(`Failed to parse state file (${msg}). Starting with empty state.`);
    return { ...EMPTY_STATE };
  }
}

export function saveState(state: SeenState): void {
  const fp = filePath();
  try {
    ensureDir(fp);
    fs.writeFileSync(fp, JSON.stringify(state, null, 2), 'utf8');
    logger.debug(`State saved to ${fp}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error(`Failed to save state file: ${msg}`);
  }
}

/** Wipes persisted state so the next run treats everything as new. */
export function clearState(): void {
  const fp = filePath();
  try {
    if (fs.existsSync(fp)) {
      fs.unlinkSync(fp);
      logger.info(`State file cleared: ${fp}`);
    } else {
      logger.info('No state file to clear.');
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error(`Failed to clear state file: ${msg}`);
  }
}
