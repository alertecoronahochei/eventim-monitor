import type { INotifier } from './notifier';
import type { NewEventAlert } from '../domain/types';

const SEP = '─'.repeat(60);

function formatAlert(alert: NewEventAlert): string {
  const lines: string[] = [];

  lines.push('');
  lines.push(SEP);

  if (alert.type === 'new_group') {
    lines.push(`🏒  NEW HOCKEY EVENT SERIES DETECTED`);
    lines.push(`    Group : ${alert.group.name}`);
    lines.push(`    ID    : ${alert.group.productGroupId}`);
    lines.push(`    Events: ${alert.group.products.length}`);

    for (const p of alert.group.products) {
      lines.push('');
      lines.push(`    ▸ ${p.name}`);
      if (p.startDate) lines.push(`      Date  : ${p.startDate}${p.startTime ? ' ' + p.startTime : ''}`);
      if (p.venue?.name) lines.push(`      Venue : ${p.venue.name}${p.venue.city ? ', ' + p.venue.city : ''}`);
      if (p.priceRange) lines.push(`      Price : ${p.priceRange}`);
      if (p.link) lines.push(`      Link  : ${p.link}`);
    }
  } else {
    const p = alert.product!;
    lines.push(`🏒  NEW HOCKEY EVENT DETECTED`);
    lines.push(`    Group : ${alert.group.name}`);
    lines.push(`    Event : ${p.name}`);
    lines.push(`    ID    : ${p.productId}`);
    if (p.startDate) lines.push(`    Date  : ${p.startDate}${p.startTime ? ' ' + p.startTime : ''}`);
    if (p.venue?.name) lines.push(`    Venue : ${p.venue.name}${p.venue.city ? ', ' + p.venue.city : ''}`);
    if (p.priceRange) lines.push(`    Price : ${p.priceRange}`);
    if (p.link) lines.push(`    Link  : ${p.link}`);
  }

  lines.push(SEP);
  lines.push('');
  return lines.join('\n');
}

export class ConsoleNotifier implements INotifier {
  readonly name = 'console';

  async notify(alert: NewEventAlert): Promise<void> {
    process.stdout.write(formatAlert(alert));
  }
}
