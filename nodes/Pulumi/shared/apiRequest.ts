import {
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type IHttpRequestMethods,
	type IHttpRequestOptions,
	type IN8nHttpFullResponse,
} from 'n8n-workflow';

import {
	DEFAULT_PULUMI_API_URL,
	PULUMI_CREDENTIAL_TYPE,
	PULUMI_OAUTH2_CREDENTIAL_TYPE,
	REQUEST_TIMEOUT_MS,
} from '../constants';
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

/** The requested token types accepted by the Pulumi OAuth token exchange. */
const REQUESTED_TOKEN_TYPES = new Set([
	'urn:pulumi:token-type:access_token:organization',
	'urn:pulumi:token-type:access_token:team',
	'urn:pulumi:token-type:access_token:personal',
	'urn:pulumi:token-type:access_token:runner',
]);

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
 * Parse a JSON response body that the runtime may deliver as a string.
 */
function parseJsonBody(value: unknown): unknown {
	if (typeof value !== 'string') {
		return value;
	}

	const trimmed = value.trim();
	if (trimmed === '') {
		return undefined;
	}

	try {
		return JSON.parse(trimmed);
	} catch {
		return value;
	}
}

/**
 * Read the authentication mode selected on the node.
 */
function readAuthentication(ctx: IExecuteFunctions, itemIndex: number): 'accessToken' | 'oAuth2' {
	const value = ctx.getNodeParameter('authentication', itemIndex, 'accessToken');
	return value === 'oAuth2' ? 'oAuth2' : 'accessToken';
}

/**
 * Build the absolute URL of a Pulumi API path from the configured base URL.
 */
async function buildRequestUrl(
	ctx: IExecuteFunctions,
	authentication: 'accessToken' | 'oAuth2',
	path: string,
): Promise<string> {
	const credentialType =
		authentication === 'oAuth2' ? PULUMI_OAUTH2_CREDENTIAL_TYPE : PULUMI_CREDENTIAL_TYPE;
	const credentialLabel = authentication === 'oAuth2' ? 'Pulumi OAuth2 API' : 'Pulumi API';

	const credentials = await ctx.getCredentials(credentialType);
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
			`The ${credentialLabel} credential has an invalid Base URL`,
			{
				description:
					'Set the Base URL to the Pulumi Cloud REST API endpoint, for example https://api.pulumi.com, or the API endpoint of your self-hosted Pulumi Cloud instance.',
			},
		);
	}

	if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
		throw new NodeOperationError(
			ctx.getNode(),
			`The ${credentialLabel} credential Base URL must use http or https`,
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
 * Exchange the OIDC identity token of the OAuth2 credential for a short-lived
 * Pulumi access token.
 *
 * The exchange calls the officially documented OAuth token exchange endpoint
 * (`POST /api/oauth/token`, RFC 8693 token exchange grant). The issued access
 * token is returned to authenticate the request; the subject token is only
 * ever sent to the Pulumi API and never included in error output.
 */
async function exchangeAccessToken(ctx: IExecuteFunctions, itemIndex: number): Promise<string> {
	const credentials = await ctx.getCredentials(PULUMI_OAUTH2_CREDENTIAL_TYPE);

	const baseUrl =
		String(credentials.baseUrl ?? '')
			.trim()
			.replace(/\/+$/, '') || DEFAULT_PULUMI_API_URL;
	const organization = String(credentials.organization ?? '').trim();
	const subjectToken = String(credentials.subjectToken ?? '');
	const requestedType = String(credentials.requestedType ?? '');
	const scope = String(credentials.scope ?? '').trim();
	const expiration = Number(credentials.expiration ?? 7200);

	if (organization === '') {
		throw new NodeOperationError(
			ctx.getNode(),
			'The Pulumi OAuth2 API credential is missing its Organization',
			{
				itemIndex,
				description:
					'Open the Pulumi OAuth2 API credential and set the organization the exchanged token should act for.',
			},
		);
	}
	if (subjectToken === '') {
		throw new NodeOperationError(
			ctx.getNode(),
			'The Pulumi OAuth2 API credential is missing its Subject Token',
			{
				itemIndex,
				description:
					'Open the Pulumi OAuth2 API credential and set the OIDC identity token issued by the external identity provider.',
			},
		);
	}
	if (!REQUESTED_TOKEN_TYPES.has(requestedType)) {
		throw new NodeOperationError(
			ctx.getNode(),
			'The Pulumi OAuth2 API credential has an invalid Requested Token Type',
			{
				itemIndex,
				description: 'Set the Requested Token Type to one of the values offered by the credential.',
			},
		);
	}
	if (
		(requestedType.endsWith(':team') ||
			requestedType.endsWith(':personal') ||
			requestedType.endsWith(':runner')) &&
		scope === ''
	) {
		throw new NodeOperationError(
			ctx.getNode(),
			'The Pulumi OAuth2 API credential needs a Scope for this token type',
			{
				itemIndex,
				description:
					'Team tokens need a scope of team:<name>, personal tokens user:<login>, and runner tokens runner:<name>.',
			},
		);
	}
	if (requestedType.endsWith(':organization') && scope !== '' && scope !== 'admin') {
		throw new NodeOperationError(
			ctx.getNode(),
			'The Pulumi OAuth2 API credential has an invalid Scope for an organization token',
			{
				itemIndex,
				description: 'Organization tokens accept only an empty scope or admin.',
			},
		);
	}

	const body: IDataObject = {
		grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange',
		audience: `urn:pulumi:org:${organization}`,
		subject_token: subjectToken,
		subject_token_type: 'urn:ietf:params:oauth:token-type:id_token',
		requested_token_type: requestedType,
	};
	if (scope !== '') {
		body.scope = scope;
	}
	if (Number.isSafeInteger(expiration) && expiration > 0) {
		body.expiration = expiration;
	}

	const exchangeOptions: IHttpRequestOptions = {
		method: 'POST',
		url: `${baseUrl}/api/oauth/token`,
		headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
		body,
		json: true,
		timeout: REQUEST_TIMEOUT_MS,
		returnFullResponse: true,
		ignoreHttpStatusErrors: true,
	};

	let exchangeResult: unknown;
	try {
		exchangeResult = await ctx.helpers.httpRequest(exchangeOptions);
	} catch (error) {
		throw mapPulumiApiError(ctx.getNode(), error, itemIndex);
	}

	if (isFullHttpResponse(exchangeResult)) {
		if (exchangeResult.statusCode < 200 || exchangeResult.statusCode >= 300) {
			throw mapPulumiHttpError(ctx.getNode(), exchangeResult, itemIndex);
		}
		exchangeResult = exchangeResult.body;
	}

	const response = parseJsonBody(exchangeResult);
	const accessToken = isPlainObject(response) ? response.access_token : undefined;
	if (typeof accessToken !== 'string' || accessToken === '') {
		throw new NodeOperationError(
			ctx.getNode(),
			'The Pulumi OAuth2 token exchange returned no access token',
			{
				itemIndex,
				description:
					'Verify the OIDC subject token and the requested token type of the Pulumi OAuth2 API credential.',
			},
		);
	}

	return accessToken;
}

/**
 * Make an authenticated request against the Pulumi Cloud REST API.
 *
 * With the access-token credential, authentication stays in the credential
 * (`credentials/PulumiApi.credentials.ts` sends `Authorization: token <token>`
 * plus the `Accept` and `Content-Type` headers), so the transport never reads
 * or rewrites the token itself.
 *
 * With the OAuth2 credential, the transport first exchanges the OIDC identity
 * token for a short-lived Pulumi access token and authenticates the request
 * with it.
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
	const authentication = readAuthentication(ctx, itemIndex);
	const url = await buildRequestUrl(ctx, authentication, path);
	const requestOptions = buildRequestOptions(method, url, options);

	let result: unknown;
	if (authentication === 'oAuth2') {
		const accessToken = await exchangeAccessToken(ctx, itemIndex);
		requestOptions.headers = {
			...requestOptions.headers,
			Authorization: `token ${accessToken}`,
		};
		try {
			result = await ctx.helpers.httpRequest(requestOptions);
		} catch (error) {
			throw mapPulumiApiError(ctx.getNode(), error, itemIndex);
		}
	} else {
		try {
			result = await ctx.helpers.httpRequestWithAuthentication.call(
				ctx,
				PULUMI_CREDENTIAL_TYPE,
				requestOptions,
			);
		} catch (error) {
			throw mapPulumiApiError(ctx.getNode(), error, itemIndex);
		}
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
