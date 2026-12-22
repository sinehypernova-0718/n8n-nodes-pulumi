import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { readBoolean, readStackBasePath } from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Build the request that deletes a stack.
 *
 * By default the stack must have no resources remaining; `force` overrides
 * that check. The endpoint answers `204 No Content` on success.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `DELETE /api/stacks/{orgName}/{projectName}/{stackName}`.
 */
export async function deleteStackRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	const qs: IDataObject = {};
	if (readBoolean(this, itemIndex, 'force')) {
		qs.force = true;
	}

	return {
		method: 'DELETE',
		path: readStackBasePath(this, itemIndex),
		qs,
	};
}
