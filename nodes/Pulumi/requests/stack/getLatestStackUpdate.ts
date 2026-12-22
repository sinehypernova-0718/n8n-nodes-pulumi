import type { IExecuteFunctions } from 'n8n-workflow';
import { readStackBasePath } from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Build the request that returns information about the most recent update to
 * a stack.
 *
 * The endpoint answers `404` when the stack has never been updated.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `GET /api/stacks/{orgName}/{projectName}/{stackName}/updates/latest`.
 */
export async function getLatestStackUpdateRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	return {
		method: 'GET',
		path: `${readStackBasePath(this, itemIndex)}/updates/latest`,
	};
}
