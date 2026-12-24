import {
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type IHttpRequestMethods,
	type IHttpRequestOptions,
	type IN8nHttpFullResponse,
} from 'n8n-workflow';

import { DEFAULT_PULUMI_API_URL, PULUMI_CREDENTIAL_TYPE, REQUEST_TIMEOUT_MS } from '../constants';
import { mapPulumiApiError, mapPulumiHttpError } from '../errors';
import { isPlainObject } from './parameterParsing';

/**
 * Options of a single Pulumi API request.
 */
export interface PulumiApiRequestOptions {
	/** Query parameters. */
	qs?: IDataObject;
	/** JSON request body. */
	body?: IDataObject;
	/** Additional request headers. */
	headers?: IDataObject;
}

/**
 * Whether a value is a full n8n HTTP response.
 */
function isFullHttpResponse(value: unknown): value is IN8nHttpFullResponse {
	return (
		isPlainObject(value) &&
		typeof (value as unknown as IN8nHttpFullResponse).statusCode === 'number' &&
		'body' in value
	);
}

/**
 * Build the absolute URL of a Pulumi API path from the configured base URL.
 */
async function buildRequestUrl(ctx: IExecuteFunctions, path: string): Promise<string> {
	const credentials = await ctx.getCredentials(PULUMI_CREDENTIAL_TYPE);
	const baseUrl =
		String(credentials.baseUrl ?? '')
			.trim()
			.replace(/\/+$/, '') || DEFAULT_PULUMI_API_URL;

	let parsed: URL;
	try {
		parsed = new URL(baseUrl);
	} catch {
		throw new NodeOperationError(
			ctx.getNode(),
			'The Pulumi API credential has an invalid Base URL',
			{
				description:
					'Set the Base URL to the Pulumi Cloud REST API endpoint, for example https://api.pulumi.com, or the API endpoint of your self-hosted Pulumi Cloud instance.',
			},
		);
	}

	if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
		throw new NodeOperationError(
			ctx.getNode(),
			'The Pulumi API credential Base URL must use http or https',
			{
				description: 'Set the Base URL to a full URL, for example https://api.pulumi.com.',
			},
		);
	}

	return `${baseUrl}/${path.replace(/^\/+/, '')}`;
}

/**
 * Build the n8n request options of a Pulumi API call.
 *
 * `returnFullResponse` and `ignoreHttpStatusErrors` are both required so the
 * status code, the headers, and the body of a failing response stay available
 * to the error mapper.
 */
function buildRequestOptions(
	method: IHttpRequestMethods,
	url: string,
	options: PulumiApiRequestOptions,
): IHttpRequestOptions {
	const headers: IDataObject = {
		Accept: 'application/vnd.pulumi+8',
		'Content-Type': 'application/json',
	};
	Object.assign(headers, options.headers ?? {});

	const requestOptions: IHttpRequestOptions = {
		method,
		url,
		headers,
		json: true,
		timeout: REQUEST_TIMEOUT_MS,
		returnFullResponse: true,
		ignoreHttpStatusErrors: true,
	};

	if (options.qs && Object.keys(options.qs).length > 0) {
		requestOptions.qs = options.qs;
	}
	if (options.body !== undefined) {
		requestOptions.body = options.body;
	}

	return requestOptions;
}

/**
 * Make an authenticated request against the Pulumi Cloud REST API.
 *
 * Authentication is handled by the Pulumi API credential which sends
 * `Authorization: token <token>` plus the `Accept` and `Content-Type` headers.
 *
 * A successful response returns the parsed body. A `204 No Content` response
 * returns `undefined`, so callers can produce an explicit success output. A
 * failed response is converted into a `NodeApiError` that preserves the HTTP
 * status, the Pulumi message, and the response body.
 *
 * @param ctx Execution context of the node.
 * @param method HTTP method of the request.
 * @param path Path of the endpoint, relative to the configured base URL.
 * @param options Query parameters, body, and additional headers.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The parsed response body of the Pulumi API.
 */
export async function pulumiApiRequest(
	ctx: IExecuteFunctions,
	method: IHttpRequestMethods,
	path: string,
	options: PulumiApiRequestOptions = {},
	itemIndex = 0,
): Promise<unknown> {
	const url = await buildRequestUrl(ctx, path);
	const requestOptions = buildRequestOptions(method, url, options);

	let result: unknown;
	try {
		result = await ctx.helpers.httpRequestWithAuthentication.call(
			ctx,
			PULUMI_CREDENTIAL_TYPE,
			requestOptions,
		);
	} catch (error) {
		throw mapPulumiApiError(ctx.getNode(), error, itemIndex);
	}

	if (isFullHttpResponse(result)) {
		if (result.statusCode >= 200 && result.statusCode < 300) {
			return result.statusCode === 204 ? undefined : result.body;
		}

		throw mapPulumiHttpError(ctx.getNode(), result, itemIndex);
	}

	// The runtime delivered the parsed body directly (for example in a
	// testing harness) instead of a full response.
	return result;
}
