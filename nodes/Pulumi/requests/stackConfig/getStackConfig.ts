import type { IExecuteFunctions } from 'n8n-workflow';
import { readStackBasePath } from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Build the request that retrieves the service-managed configuration of a
 * stack.
 *
 * The endpoint answers `404` when no service-managed configuration exists.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `GET /api/stacks/{orgName}/{projectName}/{stackName}/config`.
 */
export async function getStackConfigRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	return {
		method: 'GET',
		path: `${readStackBasePath(this, itemIndex)}/config`,
	};
}
