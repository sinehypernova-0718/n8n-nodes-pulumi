import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { readStackBasePath } from '../../shared/parameterParsing';
import { readTagBody } from './addStackTag';
import type { PulumiRequest } from '../types';

/**
 * Build the request that updates the value of an existing tag on a stack.
 *
 * Built-in tags managed by Pulumi cannot be updated and return a `400`.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `PATCH /api/stacks/{orgName}/{projectName}/{stackName}/tags/{tagName}`.
 */
export async function updateStackTagRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	const { tagName, value } = readTagBody(this, itemIndex);

	const body: IDataObject = { name: tagName, value };

	return {
		method: 'PATCH',
		path: `${readStackBasePath(this, itemIndex)}/tags/${encodeURIComponent(tagName)}`,
		body,
	};
}
