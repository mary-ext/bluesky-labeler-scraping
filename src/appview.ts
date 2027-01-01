import type { AppBskyLabelerDefs } from '@atcute/bluesky';
import { ok } from '@atcute/client';
import type { AtprotoDid } from '@atcute/lexicons/syntax';
import pmap from 'p-map';

import { createClient } from './client.ts';
import { APPVIEW_CONCURRENCY, APPVIEW_URL } from './constants.ts';

const BATCH_SIZE = 10;

/**
 * fetch detailed labeler views from Bluesky's AppView.
 *
 * @param dids labelers to look up
 * @returns views in no particular order, without the labelers that the AppView doesn't know about
 * @throws when any of the requests fail
 */
export const fetchLabelerViews = async (
	dids: readonly AtprotoDid[],
): Promise<AppBskyLabelerDefs.LabelerViewDetailed[]> => {
	const client = createClient(APPVIEW_URL);

	const batches: AtprotoDid[][] = [];
	for (let i = 0; i < dids.length; i += BATCH_SIZE) {
		batches.push(dids.slice(i, i + BATCH_SIZE));
	}

	const pages = await pmap(
		batches,
		async (batch) => {
			const { views } = await ok(
				client.get('app.bsky.labeler.getServices', { params: { dids: batch, detailed: true } }),
			);

			return views.filter((view) => view.$type === 'app.bsky.labeler.defs#labelerViewDetailed');
		},
		{ concurrency: APPVIEW_CONCURRENCY },
	);

	return pages.flat();
};
