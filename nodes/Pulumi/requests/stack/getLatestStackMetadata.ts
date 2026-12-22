import type { IExecuteFunctions } from 'n8n-workflow';
import { readStackBasePath } from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Build the request that returns metadata about a stack.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `GET /api/stacks/{orgName}/{projectName}/{stackName}/metadata`.
 */
export async function getLatestStackMetadataRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	return {
		method: 'GET',
		path: `${readStackBasePath(this, itemIndex)}/metadata`,
	};
}
