import {
	NodeApiError,
	NodeOperationError,
	type IN8nHttpFullResponse,
	type INode,
	type JsonObject,
} from 'n8n-workflow';

import { isPlainObject } from '../shared/parameterParsing';

/**
 * Context of a failed Pulumi API request, as carried into the error report.
 */
export interface PulumiApiErrorContext {
	itemIndex?: number;
}

/** A redaction pattern for credentials that could appear in an error message. */
const SENSITIVE_PATTERNS = [/(token|bearer)\s+[A-Za-z0-9_\-.]/gi, /authorization:\s*\S+/gi];

/**
 * Remove anything that looks like a credential from an error message before
 * it is surfaced in the n8n editor.
 */
function sanitizeMessage(message: string): string {
	return SENSITIVE_PATTERNS.reduce(
		(acc, pattern) => acc.replace(pattern, '$1 [redacted]'),
		message,
	);
}

/**
 * Cap an extracted API message so a huge response body cannot flood the
 * editor. The full response body stays available as error context data.
 */
function truncate(value: string, maxLength = 1_000): string {
	return value.length > maxLength ? `${value.slice(0, maxLength)}…` : value;
}

/**
 * Extract a short human-readable message from an API response body.
 *
 * Pulumi's OpenAPI documents error responses as descriptions without a
 * structured JSON error schema, so no specific field is assumed: common
 * message keys are searched for, and a plain-text body is used as-is.
 */
function extractApiMessage(body: unknown): string | undefined {
	if (typeof body === 'string') {
		const trimmed = body.trim();
		if (trimmed === '') {
			return undefined;
		}

		if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
			try {
				const parsed: unknown = JSON.parse(trimmed);
				const nested = extractApiMessage(parsed);
				if (nested !== undefined) {
					return nested;
				}
			} catch {
				// Not JSON, use the text as-is.
			}
		}

		return truncate(sanitizeMessage(trimmed));
	}

	if (isPlainObject(body)) {
		for (const key of ['message', 'error', 'msg', 'detail', 'description', 'title'] as const) {
			const value = body[key];
			if (typeof value === 'string' && value.trim() !== '') {
				return truncate(sanitizeMessage(value.trim()));
			}
			if (isPlainObject(value)) {
				const nested = extractApiMessage(value);
				if (nested !== undefined) {
					return nested;
				}
			}
		}
	}

	if (Array.isArray(body)) {
		for (const item of body) {
			const nested = extractApiMessage(item);
			if (nested !== undefined) {
				return nested;
			}
		}
	}

	return undefined;
}

/**
 * Guidance for a failed HTTP status, based only on documented Pulumi
 * behavior. Generic 4xx/5xx wording is used where Pulumi documents no
 * service-specific semantics.
 */
function describeHttpStatus(status: number, apiMessage?: string): string | undefined {
	if (apiMessage !== undefined) {
		return apiMessage;
	}

	switch (status) {
		case 400:
			return 'Pulumi rejected the request (HTTP 400). Check the operation parameters against the Pulumi Cloud REST API reference.';
		case 401:
			return 'Pulumi rejected the access token (HTTP 401). The token is missing, invalid, expired, or revoked. Update the Pulumi Auth credential.';
		case 403:
			return 'Pulumi denied access (HTTP 403). The token is valid but does not have permission for this operation or organization.';
		case 404:
			return 'Pulumi returned HTTP 404. The requested resource or endpoint was not found. Check the organization, project, stack, or tag name, and verify the Base URL points at the correct Pulumi API endpoint.';
		case 409:
			return 'Pulumi reported a conflict (HTTP 409). Another update may be in progress, or the resource is in a conflicting state.';
		case 429:
			return 'Pulumi or its identity provider rate-limited the request (HTTP 429). Wait before retrying the workflow.';
		default:
			if (status >= 500) {
				return (
					'Pulumi or its identity provider is temporarily unavailable (HTTP ' +
					status +
					'). Try again later.'
				);
			}
			return undefined;
	}
}

/**
 * Build the NodeApiError of a failed HTTP response, preserving the status
 * code, the API message, and the response body.
 */
function buildHttpError(
	node: INode,
	statusCode: number,
	statusMessage: string | undefined,
	body: unknown,
	itemIndex: number,
): NodeApiError {
	const apiMessage = extractApiMessage(body);

	const errorResponse: JsonObject = { httpCode: String(statusCode) };
	if (apiMessage !== undefined) {
		errorResponse.message = apiMessage;
	}

	const error = new NodeApiError(node, errorResponse, {
		message: `Pulumi API request failed (HTTP ${statusCode})`,
		description: describeHttpStatus(statusCode, apiMessage),
		itemIndex,
	});

	if (body !== undefined && body !== null && body !== '') {
		error.context.data = isPlainObject(body) ? body : { message: apiMessage ?? statusMessage };
	}

	return error;
}

/**
 * Map a failed full HTTP response into a NodeApiError.
 */
export function mapPulumiHttpError(
	node: INode,
	response: IN8nHttpFullResponse,
	itemIndex = 0,
): NodeApiError {
	return buildHttpError(
		node,
		response.statusCode,
		response.statusMessage,
		response.body,
		itemIndex,
	);
}

/**
 * Map an unexpected transport error into an n8n node error.
 *
 * - `NodeApiError` and `NodeOperationError` are passed through unchanged, so
 *   the status code, the Pulumi message, and the response body of a failed
 *   request stay visible in the editor.
 * - HTTP errors carried by the thrown error (for example an axios error with
 *   a `response`) are mapped with their status and body preserved.
 * - Network failures are reported as `NodeApiError` with the transport code
 *   kept as diagnostic metadata and credentials redacted.
 */
export function mapPulumiApiError(
	node: INode,
	error: unknown,
	itemIndex = 0,
): NodeApiError | NodeOperationError {
	if (error instanceof NodeApiError || error instanceof NodeOperationError) {
		return error;
	}

	if (isPlainObject(error) && isPlainObject(error.response)) {
		const response = error.response;
		const status =
			typeof response.status === 'number'
				? response.status
				: typeof response.statusCode === 'number'
					? response.statusCode
					: undefined;
		if (status !== undefined) {
			const body = response.data ?? response.body;
			return buildHttpError(
				node,
				status,
				typeof response.statusText === 'string' ? response.statusText : undefined,
				body,
				itemIndex,
			);
		}
	}

	const code =
		isPlainObject(error) && typeof error.code === 'string'
			? error.code
			: error instanceof Error && isPlainObject((error as { cause?: unknown }).cause)
				? (error as { cause: { code?: unknown } }).cause.code
				: undefined;

	const codeText = typeof code === 'string' && code.trim() !== '' ? code : undefined;
	const message = codeText
		? `Pulumi API request failed (${codeText})`
		: 'Pulumi API request failed';

	const detail =
		error instanceof Error && error.message ? sanitizeMessage(error.message) : undefined;
	const description = [
		'The request could not reach the Pulumi API. Check the Base URL in the Pulumi Auth credential and that the Pulumi Cloud instance is reachable.',
		detail === undefined ? undefined : `Details: ${truncate(detail, 500)}`,
	]
		.filter((part): part is string => part !== undefined)
		.join(' ');

	return new NodeApiError(node, {}, { message, description, itemIndex });
}
