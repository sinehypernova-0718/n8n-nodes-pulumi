import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { readRequiredString, readStackBasePath } from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Build the request that updates the service-managed configuration of a
 * stack.
 *
 * The request body sets the ESC environment reference that points the stack
 * at a service-backed configuration. The deprecated `secretsProvider`,
 * `encryptedKey`, and `encryptionSalt` fields are intentionally not exposed.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `PUT /api/stacks/{orgName}/{projectName}/{stackName}/config`.
 */
export async function updateStackConfigRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	const environment = readRequiredString(this, itemIndex, 'environment', 'Environment');

	const body: IDataObject = { environment };

	return {
		method: 'PUT',
		path: `${readStackBasePath(this, itemIndex)}/config`,
		body,
	};
}
