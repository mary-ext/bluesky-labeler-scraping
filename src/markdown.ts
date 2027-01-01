import { readFile, writeFile } from 'node:fs/promises';

import type { AppBskyLabelerDefs } from '@atcute/bluesky';

const RESULT_FILE = 'README.md';
const TABLE_RE = /(?<=<!-- table-start -->)[^]*(?=<!-- table-end -->)/;

const collator = new Intl.Collator('en-US');

const escape = (str: string): string => {
	return str.replace(/[<&|]/g, (char) => `&#${char.charCodeAt(0)};`);
};

const getDisplayName = ({ creator }: AppBskyLabelerDefs.LabelerViewDetailed): string => {
	return creator.displayName || creator.handle;
};

const readCurrentTable = async (): Promise<string | undefined> => {
	try {
		return TABLE_RE.exec(await readFile(RESULT_FILE, 'utf-8'))?.[0];
	} catch {
		return undefined;
	}
};

/**
 * generate and write `README.md` if the table contents changed.
 *
 * @param views labelers to list
 * @throws when writing `README.md` fails
 */
export const generateMarkdown = async (
	views: readonly AppBskyLabelerDefs.LabelerViewDetailed[],
): Promise<void> => {
	const sorted = views.toSorted((a, b) => {
		return (
			(b.likeCount ?? 0) - (a.likeCount ?? 0) ||
			collator.compare(getDisplayName(a), getDisplayName(b)) ||
			// display names aren't unique, and ties would otherwise reorder between runs
			(a.creator.did < b.creator.did ? -1 : 1)
		);
	});

	let table = `
| Labeler | Likes |
| --- | --- |
`;

	for (const view of sorted) {
		const { creator, likeCount = 0 } = view;
		const description = (creator.description ?? '').split('\n', 1)[0].trim();

		let body = `<a href=https://bsky.app/profile/${creator.did}><b>${escape(getDisplayName(view))}</b></a>`;
		body += `<br>${escape(description) || `<i>No description</i>`}`;

		table += `| ${body} | ${likeCount} |\n`;
	}

	if ((await readCurrentTable()) === table) {
		console.log(`[markdown] writing skipped`);
		return;
	}

	const markdown = `# Bluesky labelers

Last updated ${new Date().toISOString()}[^1]

<!-- table-start -->${table}<!-- table-end -->

[^1]: Reflecting actual changes, not when the scraper was last run
`;

	await writeFile(RESULT_FILE, markdown);
	console.log(`[markdown] wrote to ${RESULT_FILE}`);
};
