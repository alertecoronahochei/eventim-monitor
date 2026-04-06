import { config } from '../config/config';
import type { HockeyProductGroup } from '../domain/types';

/**
 * Returns true if the given string contains a hockey keyword AND the team keyword.
 * Using both guards against false positives from unrelated Brașov events.
 */
function isHockeyMatch(text: string): boolean {
  const lower = text.toLowerCase();
  const hasTeam = lower.includes(config.matching.teamKeyword);
  const hasHockey = config.matching.hockeyKeywords.some((kw) =>
    lower.includes(kw),
  );
  return hasTeam && hasHockey;
}

/**
 * Filters a list of raw product groups down to those that match our
 * CSM Corona Brașov hockey criteria.
 *
 * A group passes if:
 *   - Its own name matches, OR
 *   - Any of its products' names match.
 */
export function filterHockeyGroups(
  groups: HockeyProductGroup[],
): HockeyProductGroup[] {
  return groups
    .map((group) => {
      const groupNameMatches = isHockeyMatch(group.name);

      // Filter products — keep only hockey ones even if the group name matched.
      const hockeyProducts = group.products.filter((p) => {
        // A product in a hockey group is assumed to be hockey unless its own
        // name clearly contradicts (e.g. "Handbal" in a mixed group).
        // If the group name already matched we include all its products.
        return groupNameMatches || isHockeyMatch(p.name);
      });

      if (!groupNameMatches && hockeyProducts.length === 0) return null;

      return { ...group, products: hockeyProducts };
    })
    .filter((g): g is HockeyProductGroup => g !== null);
}
