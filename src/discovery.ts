import { ok } from '@atcute/client';
import { isAtprotoDid } from '@atcute/identity';
import type { AtprotoDid } from '@atcute/lexicons/syntax';

import { createClient } from './client.ts';
import { COLLECTION_INDEX_URLS } from './constants.ts';

const LABELER_COLLECTION = 'app.bsky.labeler.service';

const listLabelerRepos = async (service: string): Promise<Set<AtprotoDid>> => {
	const client = createClient(service);
	const dids = new Set<AtprotoDid>();

	let cursor: string | undefined;
	while (true) {
		// oxlint-disable-next-line no-await-in-loop -- cursor pagination is sequential
		const page = await ok(
			client.get('com.atproto.sync.listReposByCollection', {
				params: { collection: LABELER_COLLECTION, cursor, limit: 1_000 },
			}),
		);

		for (const { did } of page.repos) {
			if (isAtprotoDid(did)) {
				dids.add(did);
			}
		}

		// an empty page or a repeated cursor would otherwise keep a misbehaving index looping forever
		if (page.cursor === undefined || page.cursor === cursor || page.repos.length === 0) {
			return dids;
		}

		cursor = page.cursor;
	}
};

/**
 * list accounts with a labeler service record, combining every collection index that responds.
 *
 * @returns DIDs of the accounts
 * @throws when none of the indexes return any labelers
 */
export const discoverLabelers = async (): Promise<Set<AtprotoDid>> => {
	const results = await Promise.allSettled(COLLECTION_INDEX_URLS.map((url) => listLabelerRepos(url)));
	const discovered = new Set<AtprotoDid>();

	for (const [index, result] of results.entries()) {
		const url = COLLECTION_INDEX_URLS[index];

		if (result.status === 'rejected') {
			console.warn(`[discovery] ${url} failed: ${String(result.reason)}`);
			continue;
		}

		console.log(`[discovery] ${url}: ${result.value.size} labelers`);
		for (const did of result.value) {
			discovered.add(did);
		}
	}

	if (discovered.size === 0) {
		throw new Error(`no collection index returned any labelers`);
	}

	return discovered;
};
