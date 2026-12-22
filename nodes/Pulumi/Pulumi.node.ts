import {
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type INode,
	type INodeExecutionData,
	type INodeProperties,
	type INodeType,
	type INodeTypeDescription,
} from 'n8n-workflow';

import { DEFAULT_LIST_LIMIT, MAX_PAGINATION_PAGES } from './constants';
import {
	organizationDescription,
	stackConfigDescription,
	stackDescription,
	stackTagDescription,
	userDescription,
} from './descriptions';
import {
	organizationRequestBuilders,
	stackConfigRequestBuilders,
	stackRequestBuilders,
	stackTagRequestBuilders,
	userRequestBuilders,
	type PulumiRequest,
	type PulumiRequestBuilder,
} from './requests';
import { pulumiApiRequest } from './shared/apiRequest';
import { isPlainObject } from './shared/parameterParsing';

/**
 * The request builder registries of the resources, keyed by the value of the
 * resource parameter.
 *
 * Every resource resolves to the registry of its own operations, so an
 * operation value of one resource can never dispatch the request of another.
 */
const resourceRequestBuilders: Record<string, Record<string, PulumiRequestBuilder>> = {
	organization: organizationRequestBuilders,
	user: userRequestBuilders,
	stack: stackRequestBuilders,
	stackTag: stackTagRequestBuilders,
	stackConfig: stackConfigRequestBuilders,
};

/**
 * Display label of a resource, used in the error message of an operation the
 * resource does not implement.
 */
const resourceLabels: Record<string, string> = {
	organization: 'Organization',
	user: 'User',
	stack: 'Stack',
	stackTag: 'Stack Tag',
	stackConfig: 'Stack Config',
};

/**
 * Map an error of the execution to an n8n node error.
 *
 * The shared transport already reports a failed Pulumi request as a
 * `NodeApiError` and the request builders report a rejected parameter as a
 * `NodeOperationError`. Both are passed through unchanged, so the status
 * code, the Pulumi message, and the response body of a failed request stay
 * visible in the editor. Anything else is wrapped, so the editor never shows
 * a bare error.
 *
 * @param node The node that failed.
 * @param error The error that was caught.
 * @param itemIndex Index of the input item that failed.
 * @returns The error to report to the n8n runtime.
 */
function asNodeError(
	node: INode,
	error: unknown,
	itemIndex: number,
): NodeApiError | NodeOperationError {
	if (error instanceof NodeApiError || error instanceof NodeOperationError) {
		return error;
	}
	if (error instanceof Error) {
		return new NodeOperationError(node, error, { itemIndex });
	}

	return new NodeOperationError(node, String(error), { itemIndex });
}

/**
 * The output of a failed item when Continue On Fail is enabled.
 *
 * A failed Pulumi request carries the response body of the API as the context
 * data of its `NodeApiError`, and that body is kept in the output next to the
 * error message. The error message always wins over a body field of the same
 * name, so the output keeps the shape `{ error: ... }`.
 *
 * @param error The error that was caught.
 * @returns The output of the failed item.
 */
function continueOnFailOutput(error: unknown): IDataObject {
	const message = error instanceof Error ? error.message : String(error);

	if (error instanceof NodeApiError) {
		const data: unknown = error.context?.data;
		if (isPlainObject(data)) {
			return { ...data, error: message };
		}
	}

	return { error: message };
}

/**
 * The list operations that paginate with a continuation token, keyed by the
 * response array they iterate.
 */
const LIST_OPERATIONS: Record<string, { listKey: 'stacks' | 'members'; pageSize: boolean }> = {
	'user:listStacks': { listKey: 'stacks', pageSize: true },
	'organization:listMembers': { listKey: 'members', pageSize: false },
};

/**
 * Fetch a continuation-token-paginated Pulumi list and return its entries.
 *
 * A limited read keeps requesting at most the remaining results per page;
 * Return All keeps requesting until the continuation token runs out. The
 * pagination is guarded against loops: a repeated continuation token and an
 * excessive page count both fail with an actionable error.
 */
async function fetchPaginatedList(
	ctx: IExecuteFunctions,
	request: PulumiRequest,
	itemIndex: number,
	listKey: 'stacks' | 'members',
	pageSize: boolean,
	returnAll: boolean,
	limit: number,
): Promise<IDataObject[]> {
	if (!returnAll && (!Number.isSafeInteger(limit) || limit < 1)) {
		throw new NodeOperationError(ctx.getNode(), 'Limit must be a positive whole number', {
			itemIndex,
		});
	}

	const items: IDataObject[] = [];
	let continuationToken: string | undefined;
	const seenTokens = new Set<string>();
	let page = 0;

	while (true) {
		const qs: IDataObject = { ...(request.qs ?? {}) };
		if (continuationToken !== undefined) {
			qs.continuationToken = continuationToken;
		}
		if (pageSize && !returnAll) {
			qs.maxResults = Math.max(1, limit - items.length);
		}

		const response = await pulumiApiRequest(
			ctx,
			request.method,
			request.path,
			{ qs, body: request.body },
			itemIndex,
		);

		if (!isPlainObject(response)) {
			throw new NodeOperationError(ctx.getNode(), 'Pulumi returned an invalid list response', {
				itemIndex,
				description: `Expected the response to contain a "${listKey}" array.`,
			});
		}

		const entries = response[listKey];
		if (!Array.isArray(entries)) {
			throw new NodeOperationError(ctx.getNode(), 'Pulumi returned an invalid list response', {
				itemIndex,
				description: `Expected the response to contain a "${listKey}" array.`,
			});
		}

		for (const entry of entries) {
			if (!isPlainObject(entry)) {
				throw new NodeOperationError(ctx.getNode(), 'Pulumi returned an invalid list entry', {
					itemIndex,
				});
			}
		}

		items.push(...(entries as IDataObject[]));

		const token = response.continuationToken;
		if (token === undefined || token === null || token === '') {
			break;
		}
		if (typeof token !== 'string') {
			throw new NodeOperationError(ctx.getNode(), 'Pulumi returned an invalid continuation token', {
				itemIndex,
			});
		}
		if (seenTokens.has(token)) {
			throw new NodeOperationError(
				ctx.getNode(),
				'Pulumi returned the same continuation token twice, so pagination cannot progress',
				{ itemIndex },
			);
		}

		seenTokens.add(token);
		continuationToken = token;
		page += 1;
		if (page >= MAX_PAGINATION_PAGES) {
			throw new NodeOperationError(
				ctx.getNode(),
				`The Pulumi list paginated past the ${MAX_PAGINATION_PAGES}-page safety limit`,
				{ itemIndex },
			);
		}
		if (!returnAll && items.length >= limit) {
			break;
		}
	}

	if (!returnAll && items.length > limit) {
		items.length = limit;
	}

	return items;
}

/**
 * Normalize a single-operation response into the JSON output items.
 *
 * A `204 No Content` response (reported as `undefined` by the transport) is
 * surfaced as `{ success: true }`. Any other non-object response is rejected.
 */
function singleResponseItems(
	response: unknown,
	resource: string,
	operation: string,
	node: INode,
	itemIndex: number,
): IDataObject[] {
	if (response === undefined || response === null || response === '') {
		return [{ success: true }];
	}

	if (isPlainObject(response)) {
		return [response];
	}

	throw new NodeOperationError(node, 'Pulumi returned an unexpected response', {
		itemIndex,
		description: `The ${resourceLabels[resource] ?? resource} "${operation}" operation expected a JSON object response.`,
	});
}

/**
 * The properties of the node.
 */
const nodeProperties: INodeProperties[] = [
	{
		displayName: 'Authentication',
		name: 'authentication',
		type: 'options',
		options: [
			{
				name: 'Access Token',
				value: 'accessToken',
				description: 'Authenticate with a Pulumi Cloud access token',
			},
			{
				name: 'OAuth2 (Token Exchange)',
				value: 'oAuth2',
				description:
					'Exchange an OIDC identity token for a short-lived Pulumi access token on every request. Experimental.',
			},
		],
		default: 'accessToken',
	},
	{
		displayName: 'Resource',
		name: 'resource',
		type: 'options',
		noDataExpression: true,
		options: [
			{
				name: 'Organization',
				value: 'organization',
				description: 'Read organizations and their members',
			},
			{
				name: 'Stack',
				value: 'stack',
				description: 'Create and manage stacks and their state',
			},
			{
				name: 'Stack Config',
				value: 'stackConfig',
				description: 'Manage the service-managed configuration of a stack',
			},
			{
				name: 'Stack Tag',
				value: 'stackTag',
				description: 'Manage the tags of a stack',
			},
			{
				name: 'User',
				value: 'user',
				description: 'Read the authenticated user and their stacks',
			},
		],
		default: 'stack',
	},
	...organizationDescription,
	...userDescription,
	...stackDescription,
	...stackTagDescription,
	...stackConfigDescription,
];

export class Pulumi implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Pulumi',
		name: 'pulumi',
		// Themed icon form: n8n expects a light and a dark variant. The official
		// Pulumi logo mark ships a light and a dark file; both render the
		// same colored logomark and are theme-neutral. The paths are relative
		// to this file (nodes/Pulumi/).
		icon: { light: 'file:../../icons/pulumi.svg', dark: 'file:../../icons/pulumi.dark.svg' },
		group: ['input'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Manage Pulumi Cloud organizations, stacks, stack tags, and stack configuration from your n8n workflows.',
		defaults: {
			name: 'Pulumi',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'pulumiApi',
				required: true,
				displayOptions: {
					show: {
						authentication: ['accessToken'],
					},
				},
			},
			{
				name: 'pulumiOAuth2Api',
				required: true,
				displayOptions: {
					show: {
						authentication: ['oAuth2'],
					},
				},
			},
		],
		properties: nodeProperties,
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;

				const requestBuilders = resourceRequestBuilders[resource];
				if (!requestBuilders) {
					throw new NodeOperationError(
						this.getNode(),
						`The resource "${resource}" is not implemented yet`,
						{ itemIndex: i },
					);
				}

				const buildRequest = requestBuilders[operation];
				if (!buildRequest) {
					throw new NodeOperationError(
						this.getNode(),
						`The ${resourceLabels[resource] ?? resource} operation "${operation}" is not implemented yet`,
						{ itemIndex: i },
					);
				}

				const request = await buildRequest.call(this, i);

				const listOperation = LIST_OPERATIONS[`${resource}:${operation}`];
				if (listOperation) {
					const returnAll = this.getNodeParameter('returnAll', i, false) === true;
					const limit = this.getNodeParameter('limit', i, DEFAULT_LIST_LIMIT) as number;
					const entries = await fetchPaginatedList(
						this,
						request,
						i,
						listOperation.listKey,
						listOperation.pageSize,
						returnAll,
						limit,
					);

					returnData.push(
						...this.helpers.constructExecutionMetaData(this.helpers.returnJsonArray(entries), {
							itemData: { item: i },
						}),
					);
					continue;
				}

				const response = await pulumiApiRequest(
					this,
					request.method,
					request.path,
					{ qs: request.qs, body: request.body },
					i,
				);

				const responseData = singleResponseItems(response, resource, operation, this.getNode(), i);

				returnData.push(
					...this.helpers.constructExecutionMetaData(this.helpers.returnJsonArray(responseData), {
						itemData: { item: i },
					}),
				);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push(
						...this.helpers.constructExecutionMetaData(
							this.helpers.returnJsonArray(continueOnFailOutput(error)),
							{ itemData: { item: i } },
						),
					);
					continue;
				}

				throw asNodeError(this.getNode(), error, i);
			}
		}

		return [returnData];
	}
}
