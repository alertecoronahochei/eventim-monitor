// ─── Internal domain model ────────────────────────────────────────────────────
// These types are what the rest of the app works with. They are decoupled from
// the raw Eventim API response shape so that API changes only require updating
// the mapper, not the whole codebase.

export interface Venue {
  name?: string;
  city?: string;
  country?: string;
}

export interface HockeyProduct {
  productId: string;
  name: string;
  startDate?: string;
  startTime?: string;
  venue?: Venue;
  /** Direct link to the event page on Eventim. */
  link?: string;
  /** Raw ticket price range string, e.g. "20 – 80 RON". */
  priceRange?: string;
}

export interface HockeyProductGroup {
  productGroupId: string;
  name: string;
  products: HockeyProduct[];
}

// ─── Persistence ──────────────────────────────────────────────────────────────

export interface SeenState {
  /** Set of productGroupIds already alerted. */
  seenGroupIds: string[];
  /** Set of productIds already alerted. */
  seenProductIds: string[];
  lastChecked: string; // ISO date string
}

// ─── Alert ────────────────────────────────────────────────────────────────────

export type AlertType = 'new_group' | 'new_product';

export interface NewEventAlert {
  type: AlertType;
  group: HockeyProductGroup;
  /** Populated when type === 'new_product'. */
  product?: HockeyProduct;
}

// ─── Raw Eventim API shapes ───────────────────────────────────────────────────
// Intentionally loose (lots of `unknown`) so we fail gracefully on API changes.

export interface RawProduct {
  productId?: unknown;
  name?: unknown;
  startDate?: unknown;
  startTime?: unknown;
  link?: unknown;
  url?: unknown;
  venue?: unknown;
  location?: unknown;
  priceMin?: unknown;
  priceMax?: unknown;
  currency?: unknown;
  [key: string]: unknown;
}

export interface RawProductGroup {
  productGroupId?: unknown;
  name?: unknown;
  displayName?: unknown;
  products?: unknown;
  items?: unknown;
  [key: string]: unknown;
}

export interface RawApiResponse {
  productGroups?: unknown;
  groups?: unknown;
  items?: unknown;
  [key: string]: unknown;
}
