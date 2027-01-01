import pmap from 'p-map';

import { fetchLabelerViews } from '../src/appview.ts';
import { DISK_CONCURRENCY, MAX_REMOVAL_RATIO } from '../src/constants.ts';
import { discoverLabelers } from '../src/discovery.ts';
import { listStoredLabelers, removeLabeler, writeLabeler } from '../src/io.ts';
import { generateMarkdown } from '../src/markdown.ts';

const [stored, discovered] = await Promise.all([listStoredLabelers(), discoverLabelers()]);

// stored labelers are looked up again even if no index lists them, as the AppView keeps serving labelers whose
// PDS has gone away
const dids = [...stored.union(discovered)];
const views = await fetchLabelerViews(dids);

const served = new Set(views.map((view) => view.creator.did));
const added = served.difference(stored);
const removed = stored.difference(served);

console.log(
	`[appview] ${served.size}/${dids.length} labelers served (${added.size} added, ${removed.size} removed)`,
);

if (removed.size > stored.size * MAX_REMOVAL_RATIO) {
	throw new Error(`refusing to remove ${removed.size} of ${stored.size} stored labelers`);
}

await pmap(views, writeLabeler, { concurrency: DISK_CONCURRENCY });
await pmap(removed, removeLabeler, { concurrency: DISK_CONCURRENCY });
await generateMarkdown(views);
