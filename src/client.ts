import { Client, retryFetchHandler, simpleFetchHandler } from '@atcute/client';

import { REQUEST_TIMEOUT_MS, USER_AGENT } from './constants.ts';

const fetchWithDefaults: typeof globalThis.fetch = (input, init) => {
	const headers = new Headers(init?.headers);
	headers.set('user-agent', USER_AGENT);

	const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
	const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;

	return fetch(input, { ...init, headers, signal });
};

/**
 * create an XRPC client that times out slow requests, and retries those that were rate limited or met with a
 * server error.
 *
 * @param service base URL of the service
 * @returns client for the service
 */
export const createClient = (service: string): Client => {
	return new Client({
		handler: retryFetchHandler({
			handler: simpleFetchHandler({ service, fetch: fetchWithDefaults }),
			shouldRetry: ({ status }) => status === 429 || status >= 500,
			onRetry: ({ status }, _attempt, delay) => {
				console.warn(`[client] ${service} returned ${status}, retrying in ${Math.round(delay)} ms`);
			},
		}),
	});
};
