import type { IExecuteFunctions } from 'n8n-workflow';
import { readStackBasePath } from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Build the request that exports the current state of a stack as an untyped
 * deployment object.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `GET /api/stacks/{orgName}/{projectName}/{stackName}/export`.
 */
export async function exportStackRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	return {
		method: 'GET',
		path: `${readStackBasePath(this, itemIndex)}/export`,
	};
}
