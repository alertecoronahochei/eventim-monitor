/**
 * simulate-detection.ts
 *
 * Demonstrates the full detection pipeline with synthetic data.
 * Does NOT hit the live Eventim API.
 *
 * Usage:
 *   npx ts-node scripts/simulate-detection.ts
 */

import { mapApiResponse } from '../src/domain/mapper';
import { filterHockeyGroups } from '../src/services/matcher';
import { detectChanges } from '../src/services/changeDetector';
import { ConsoleNotifier } from '../src/notifications/consoleNotifier';
import { WindowsNotifier } from '../src/notifications/windowsNotifier';
import { SoundNotifier } from '../src/notifications/soundNotifier';
import { EmailNotifier } from '../src/notifications/emailNotifier';
import type { INotifier } from '../src/notifications/notifier';
import type { SeenState } from '../src/domain/types';

// ── Synthetic API response mimicking a real Eventim productGroups payload ─────
const fakeApiResponse = {
  productGroups: [
    {
      productGroupId: 'TEST-GROUP-001',
      name: 'CSM Corona Brașov: Hochei vs Steaua București',
      products: [
        {
          productId: 'TEST-PROD-001',
          name: 'CSM Corona Brașov: Hochei vs Steaua București',
          startDate: '2026-04-05',
          startTime: '18:00',
          venue: { name: 'Patinarul Olimpic', city: 'Brașov' },
          link: 'https://www.eventim.ro/tickets/test-event',
          priceMin: 25,
          priceMax: 80,
          currency: 'RON',
        },
        {
          productId: 'TEST-PROD-002',
          name: 'CSM Corona Brașov: Hochei vs Dinamo',
          startDate: '2026-04-12',
          startTime: '19:00',
          venue: { name: 'Patinarul Olimpic', city: 'Brașov' },
          link: 'https://www.eventim.ro/tickets/test-event-2',
          priceMin: 25,
          priceMax: 80,
          currency: 'RON',
        },
      ],
    },
    {
      // This group should be filtered OUT (not hockey)
      productGroupId: 'TEST-GROUP-002',
      name: 'Corona Brașov: Baschet',
      products: [
        {
          productId: 'TEST-PROD-003',
          name: 'Corona Brașov: Baschet vs CSM Oradea',
          startDate: '2026-04-08',
        },
      ],
    },
  ],
};

async function main(): Promise<void> {
  console.log('\n═══════════════════════════════════════════════');
  console.log('  Eventim Monitor — Detection Pipeline Simulation');
  console.log('═══════════════════════════════════════════════\n');

  // Step 1: Map raw API → domain model
  const allGroups = mapApiResponse(fakeApiResponse);
  console.log(`[1] Mapped ${allGroups.length} group(s) from fake API response`);

  // Step 2: Filter for hockey
  const hockeyGroups = filterHockeyGroups(allGroups);
  console.log(`[2] ${hockeyGroups.length} group(s) passed the hockey filter`);
  console.log(`    → Groups: ${hockeyGroups.map((g) => g.name).join(', ')}`);

  // Step 3: Detect changes against empty state (simulates first run)
  const emptyState: SeenState = { seenGroupIds: [], seenProductIds: [], lastChecked: '' };
  const { alerts, nextState } = detectChanges(hockeyGroups, emptyState);
  console.log(`[3] Change detector produced ${alerts.length} alert(s)\n`);

  // Step 4: Notify via all notifiers
  const notifiers: INotifier[] = [
    new ConsoleNotifier(),
    new WindowsNotifier(),
    new SoundNotifier(),
    new EmailNotifier(),
  ];
  for (const alert of alerts) {
    for (const notifier of notifiers) {
      await notifier.notify(alert);
    }
  }

  // Step 5: Show what would be saved to state.json
  console.log('\n[5] State that would be persisted:');
  console.log(JSON.stringify(nextState, null, 2));

  // Step 6: Prove that a second run with the same state fires no alerts
  const { alerts: secondRunAlerts } = detectChanges(hockeyGroups, nextState);
  console.log(`\n[6] Re-running with persisted state → ${secondRunAlerts.length} new alert(s) (expected: 0)\n`);

  if (secondRunAlerts.length === 0) {
    console.log('✓ Deduplication works correctly — no duplicate alerts on re-run.\n');
  }
}

main().catch((err) => {
  console.error('Simulation failed:', err);
  process.exit(1);
});
