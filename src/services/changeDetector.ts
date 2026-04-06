import type { HockeyProductGroup, NewEventAlert, SeenState } from '../domain/types';

/**
 * Compares the current hockey groups from the API against the persisted seen
 * state and returns alerts for everything that is genuinely new.
 *
 * Rules:
 *   - A 'new_group' alert fires once per productGroupId.
 *   - A 'new_product' alert fires once per productId inside a known group.
 *   - If both the group and a product inside it are new, we emit only
 *     'new_group' for the group itself (to avoid alert spam), plus individual
 *     'new_product' alerts for every product in that new group.
 */
export function detectChanges(
  currentGroups: HockeyProductGroup[],
  state: SeenState,
): { alerts: NewEventAlert[]; nextState: SeenState } {
  const alerts: NewEventAlert[] = [];

  const seenGroupIds = new Set(state.seenGroupIds);
  const seenProductIds = new Set(state.seenProductIds);

  for (const group of currentGroups) {
    const isNewGroup = !seenGroupIds.has(group.productGroupId);

    if (isNewGroup) {
      // Alert for the group itself.
      alerts.push({ type: 'new_group', group });
      seenGroupIds.add(group.productGroupId);
    }

    // Alert for every product we haven't seen yet.
    for (const product of group.products) {
      if (!seenProductIds.has(product.productId)) {
        alerts.push({ type: 'new_product', group, product });
        seenProductIds.add(product.productId);
      }
    }
  }

  const nextState: SeenState = {
    seenGroupIds: Array.from(seenGroupIds),
    seenProductIds: Array.from(seenProductIds),
    lastChecked: new Date().toISOString(),
  };

  return { alerts, nextState };
}
