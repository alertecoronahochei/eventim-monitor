import { config } from '../config/config';
import { logger } from '../utils/logger';

const BASE_URL =
  'https://public-api.eventim.com/websearch/search/api/exploration/v2/productGroups';

function buildUrl(): string {
  const params = new URLSearchParams({
    webId: config.api.webId,
    search_term: config.api.searchTerm,
    language: config.api.language,
    retail_partner: config.api.retailPartner,
    sort: config.api.sort,
    tags: config.api.tags,
  });
  return `${BASE_URL}?${params.toString()}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fetches the productGroups endpoint with automatic retry on transient errors.
 * Returns the parsed JSON body, or throws after exhausting retries.
 */
export async function fetchProductGroups(): Promise<unknown> {
  const url = buildUrl();
  const { maxRetries, retryDelayMs, requestTimeoutMs } = config.polling;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    let controller: AbortController | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    try {
      controller = new AbortController();
      timeoutId = setTimeout(
        () => controller!.abort(),
        requestTimeoutMs,
      );

      logger.debug(`Fetching Eventim API (attempt ${attempt}/${maxRetries})`, { url });

      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'Accept-Language': config.api.language,
          'User-Agent': 'eventim-monitor/1.0 (local)',
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(`HTTP ${response.status} ${response.statusText}: ${text.slice(0, 200)}`);
      }

      const json = await response.json();
      logger.debug('API response received successfully');
      return json;
    } catch (err) {
      clearTimeout(timeoutId);

      const isLastAttempt = attempt === maxRetries;
      const errMsg = err instanceof Error ? err.message : String(err);

      if (isLastAttempt) {
        logger.error(`All ${maxRetries} fetch attempts failed. Last error: ${errMsg}`);
        throw err;
      }

      logger.warn(
        `Fetch attempt ${attempt}/${maxRetries} failed: ${errMsg}. Retrying in ${retryDelayMs}ms…`,
      );
      await sleep(retryDelayMs);
    }
  }

  // Unreachable but required for TypeScript.
  throw new Error('fetchProductGroups: unexpected exit from retry loop');
}
