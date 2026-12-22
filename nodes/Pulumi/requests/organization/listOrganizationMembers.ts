import { NodeOperationError, type IDataObject, type IExecuteFunctions } from 'n8n-workflow';
import {
	readBoolean,
	readOrganizationBasePath,
	readOptionalString,
} from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/** The organization member list kinds documented by the Pulumi API. */
const MEMBER_KINDS = new Set(['backend', 'frontend', 'service-principal']);

/**
 * Build the request that lists the members of an organization.
 *
 * Pagination is handled by the node execution path, which appends the
 * `continuationToken` query parameter page by page.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `GET /api/orgs/{orgName}/members`.
 */
export async function listOrganizationMembersRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	const type = readOptionalString(this, itemIndex, 'type', 'frontend') ?? 'frontend';
	if (!MEMBER_KINDS.has(type)) {
		throw new NodeOperationError(this.getNode(), 'Invalid organization member type', {
			itemIndex,
			description: 'The member type must be one of backend, frontend, or service-principal.',
		});
	}

	const qs: IDataObject = { type };
	if (readBoolean(this, itemIndex, 'includeSuspended')) {
		qs.includeSuspended = true;
	}

	return {
		method: 'GET',
		path: `${readOrganizationBasePath(this, itemIndex)}/members`,
		qs,
	};
}
