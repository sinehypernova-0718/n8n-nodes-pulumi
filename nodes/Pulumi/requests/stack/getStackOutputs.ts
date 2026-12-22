import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { readOptionalString, readStackBasePath } from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Build the request that returns the outputs of a stack.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `GET /api/stacks/{orgName}/{projectName}/{stackName}/outputs`.
 */
export async function getStackOutputsRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	const readingUpdateID = readOptionalString(this, itemIndex, 'readingUpdateID');
	const qs: IDataObject = {};
	if (readingUpdateID !== undefined) {
		qs.readingUpdateID = readingUpdateID;
	}

	return {
		method: 'GET',
		path: `${readStackBasePath(this, itemIndex)}/outputs`,
		qs,
	};
}
