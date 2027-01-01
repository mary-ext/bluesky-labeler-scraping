import assert from 'node:assert/strict';
import { glob, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import type { AppBskyLabelerDefs } from '@atcute/bluesky';
import { isAtprotoDid } from '@atcute/identity';
import type { AtprotoDid, Did } from '@atcute/lexicons/syntax';

const LABELERS_DIR = 'labelers';

const didToPath = (did: Did): string => {
	return `${LABELERS_DIR}/${did.slice('did:'.length).replace(':', '/')}.json`;
};

/**
 * list the labelers stored under `labelers/`.
 *
 * @returns DIDs of the stored labelers
 * @throws when a file isn't named after a valid DID
 */
export const listStoredLabelers = async (): Promise<Set<AtprotoDid>> => {
	const dids = new Set<AtprotoDid>();

	for await (const relname of glob('*/*.json', { cwd: LABELERS_DIR })) {
		const did = `did:${relname.replace(/\.json$/, '').replace('/', ':')}`;
		assert(isAtprotoDid(did), `invalid labeler path: ${relname}`);

		dids.add(did);
	}

	return dids;
};

/**
 * store a labeler under `labelers/`.
 *
 * @param view labeler view to store
 * @throws when writing the file fails
 */
export const writeLabeler = async (view: AppBskyLabelerDefs.LabelerViewDetailed): Promise<void> => {
	// like counts change too often to be worth tracking
	const { $type: _type, likeCount: _likeCount, ...stored } = view;
	const path = didToPath(view.creator.did);

	await mkdir(dirname(path), { recursive: true });
	await writeFile(path, `${JSON.stringify(stored, null, 2)}\n`);
};

/**
 * remove a labeler from `labelers/`, succeeding silently if it isn't stored.
 *
 * @param did labeler to remove
 * @throws when removal fails for reasons other than a missing file
 */
export const removeLabeler = async (did: AtprotoDid): Promise<void> => {
	await rm(didToPath(did), { force: true });
};
