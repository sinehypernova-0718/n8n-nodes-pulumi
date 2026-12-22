import { NodeOperationError, type IDataObject, type IExecuteFunctions } from 'n8n-workflow';
import { isPlainObject } from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Build the request that lists the stacks accessible to the authenticated
 * user.
 *
 * Only configured filters are included. Pagination is handled by the node
 * execution path, which appends `continuationToken` and `maxResults` page by
 * page.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `GET /api/user/stacks`.
 */
export async function listUserStacksRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	const qs: IDataObject = {};

	const filters = this.getNodeParameter('filters', itemIndex, {});
	if (isPlainObject(filters)) {
		for (const [apiParameter, parameterName] of [
			['organization', 'organization'],
			['project', 'project'],
			['roleID', 'roleID'],
			['tagName', 'tagName'],
			['tagValue', 'tagValue'],
		] as const) {
			const value = filters[parameterName];
			if (typeof value === 'string' && value.trim() !== '') {
				qs[apiParameter] = value.trim();
			}
		}
	}

	if (qs.tagValue !== undefined && qs.tagName === undefined) {
		throw new NodeOperationError(this.getNode(), 'Tag Value requires Tag Name', {
			itemIndex,
			description:
				'The Pulumi API only filters stacks by tag value when a tag name is also provided. Add the Tag Name filter.',
		});
	}

	return {
		method: 'GET',
		path: '/api/user/stacks',
		qs,
	};
}
