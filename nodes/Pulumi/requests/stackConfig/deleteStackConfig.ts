import type { IExecuteFunctions } from 'n8n-workflow';
import { readStackBasePath } from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Build the request that removes the service-managed configuration of a
 * stack.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `DELETE /api/stacks/{orgName}/{projectName}/{stackName}/config`.
 */
export async function deleteStackConfigRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	return {
		method: 'DELETE',
		path: `${readStackBasePath(this, itemIndex)}/config`,
	};
}
