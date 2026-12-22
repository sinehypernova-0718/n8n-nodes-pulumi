import { NodeOperationError, type IDataObject, type IExecuteFunctions } from 'n8n-workflow';
import { readRequiredString, readStackBasePath } from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Read the tag name and value of a tag operation from the node parameters.
 */
export function readTagBody(
	ctx: IExecuteFunctions,
	itemIndex: number,
): { tagName: string; value: string } {
	const tagName = readRequiredString(ctx, itemIndex, 'tagName', 'Tag name');

	const rawValue = ctx.getNodeParameter('value', itemIndex, '');
	if (typeof rawValue !== 'string') {
		throw new NodeOperationError(ctx.getNode(), 'Tag value must be a string', { itemIndex });
	}
	if (rawValue.trim() === '') {
		throw new NodeOperationError(ctx.getNode(), 'Tag value is required', { itemIndex });
	}

	return { tagName, value: rawValue };
}

/**
 * Build the request that creates a new tag on a stack.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `POST /api/stacks/{orgName}/{projectName}/{stackName}/tags`.
 */
export async function addStackTagRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	const { tagName, value } = readTagBody(this, itemIndex);

	const body: IDataObject = { name: tagName, value };

	return {
		method: 'POST',
		path: `${readStackBasePath(this, itemIndex)}/tags`,
		body,
	};
}
