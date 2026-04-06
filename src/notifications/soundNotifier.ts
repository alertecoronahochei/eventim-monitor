import type { INotifier } from './notifier';
import type { NewEventAlert } from '../domain/types';
import { logger } from '../utils/logger';
import { exec } from 'child_process';

/**
 * Plays an audible alert (repeated beeps) when a new event is detected.
 * Uses PowerShell [Console]::Beep on Windows.
 */
export class SoundNotifier implements INotifier {
  readonly name = 'sound';

  async notify(_alert: NewEventAlert): Promise<void> {
    // Loud, repeated alarm pattern — 3 rounds of ascending beeps with pauses.
    const round = [
      '[Console]::Beep(1000, 400)',
      '[Console]::Beep(1300, 400)',
      '[Console]::Beep(1600, 600)',
    ].join('; ');

    const beeps = [
      round,
      'Start-Sleep -Milliseconds 300',
      round,
      'Start-Sleep -Milliseconds 300',
      round,
    ].join('; ');

    const command = `powershell -NoProfile -Command "${beeps}"`;

    await new Promise<void>((resolve) => {
      exec(command, (err) => {
        if (err) {
          logger.warn(`Sound notification failed: ${err.message}`);
        }
        resolve();
      });
    });
  }
}
