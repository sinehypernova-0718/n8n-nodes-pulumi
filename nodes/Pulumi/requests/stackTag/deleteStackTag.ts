import type { IExecuteFunctions } from 'n8n-workflow';
import { readRequiredString, readStackBasePath } from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Build the request that removes a specific tag from a stack.
 *
 * Built-in tags managed by Pulumi cannot be deleted and return a `400`.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `DELETE /api/stacks/{orgName}/{projectName}/{stackName}/tags/{tagName}`.
 */
export async function deleteStackTagRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	const tagName = readRequiredString(this, itemIndex, 'tagName', 'Tag name');

	return {
		method: 'DELETE',
		path: `${readStackBasePath(this, itemIndex)}/tags/${encodeURIComponent(tagName)}`,
	};
}
