import type { IExecuteFunctions } from 'n8n-workflow';
import { readOrganizationBasePath } from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Build the request that gets the metadata of an organization.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `GET /api/orgs/{orgName}/metadata`.
 */
export async function getOrganizationMetadataRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	return {
		method: 'GET',
		path: `${readOrganizationBasePath(this, itemIndex)}/metadata`,
	};
}
