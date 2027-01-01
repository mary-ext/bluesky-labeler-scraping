export const APPVIEW_URL = 'https://public.api.bsky.app';

// no single index is complete: Bluesky's relays never backfilled many of the older labelers, while lightrail
// lacks some that the relays have.
export const COLLECTION_INDEX_URLS = [
	'https://lightrail.microcosm.blue',
	'https://relay1.us-east.bsky.network',
	'https://relay1.us-west.bsky.network',
] as const;

export const USER_AGENT = 'github:mary-ext/bluesky-labeler-scraping';
export const REQUEST_TIMEOUT_MS = 30_000;

export const APPVIEW_CONCURRENCY = 8;
export const DISK_CONCURRENCY = 32;

/** maximum share of stored labelers that a single run may remove. */
export const MAX_REMOVAL_RATIO = 0.25;
