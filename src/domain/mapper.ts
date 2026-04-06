import type {
  HockeyProduct,
  HockeyProductGroup,
  RawApiResponse,
  RawProduct,
  RawProductGroup,
  Venue,
} from './types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function asString(v: unknown): string | undefined {
  return typeof v === 'string' && v.length > 0 ? v : undefined;
}

function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

// ─── Venue ────────────────────────────────────────────────────────────────────

function mapVenue(raw: unknown): Venue | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const name = asString(r['name']) ?? asString(r['venueName']);
  const city = asString(r['city']) ?? asString(r['cityName']);
  const country = asString(r['country']) ?? asString(r['countryName']);
  if (!name && !city) return undefined;
  return { name, city, country };
}

// ─── Product ──────────────────────────────────────────────────────────────────

function buildPriceRange(raw: RawProduct): string | undefined {
  const min = raw['priceMin'];
  const max = raw['priceMax'];
  const currency = asString(raw['currency']) ?? 'RON';
  if (typeof min === 'number' && typeof max === 'number') {
    return min === max ? `${min} ${currency}` : `${min} – ${max} ${currency}`;
  }
  if (typeof min === 'number') return `from ${min} ${currency}`;
  return undefined;
}

function mapProduct(raw: unknown): HockeyProduct | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as RawProduct;

  const productId = asString(r['productId']);
  if (!productId) return null; // non-negotiable — we need a stable ID

  const name = asString(r['name']) ?? asString(r['displayName']) ?? '(unnamed)';
  const link =
    asString(r['link']) ??
    asString(r['url']) ??
    asString(r['productUrl']) ??
    undefined;

  const venueRaw = r['venue'] ?? r['location'] ?? r['eventLocation'];
  const venue = mapVenue(venueRaw);

  return {
    productId,
    name,
    startDate: asString(r['startDate']),
    startTime: asString(r['startTime']),
    venue,
    link,
    priceRange: buildPriceRange(r),
  };
}

// ─── Product group ────────────────────────────────────────────────────────────

function mapProductGroup(raw: unknown): HockeyProductGroup | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as RawProductGroup;

  const productGroupId = asString(r['productGroupId']);
  if (!productGroupId) return null;

  const name =
    asString(r['name']) ?? asString(r['displayName']) ?? '(unnamed group)';

  const rawProducts = asArray(r['products'] ?? r['items'] ?? r['events']);
  const products = rawProducts
    .map(mapProduct)
    .filter((p): p is HockeyProduct => p !== null);

  return { productGroupId, name, products };
}

// ─── Top-level ────────────────────────────────────────────────────────────────

/**
 * Maps the raw Eventim productGroups API response to our internal domain model.
 * Designed to survive partial or evolving API shapes.
 */
export function mapApiResponse(raw: unknown): HockeyProductGroup[] {
  if (!raw || typeof raw !== 'object') return [];

  const r = raw as RawApiResponse;

  // Try the known top-level keys in order of likelihood.
  const rawGroups = asArray(
    r['productGroups'] ??
    r['groups'] ??
    r['items'] ??
    r['results']
  );

  return rawGroups
    .map(mapProductGroup)
    .filter((g): g is HockeyProductGroup => g !== null);
}
