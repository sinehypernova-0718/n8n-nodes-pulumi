import { listOrganizationMembersRequest } from './listOrganizationMembers';
import { getOrganizationMetadataRequest } from './getOrganizationMetadata';
import { getOrganizationRequest } from './getOrganization';
import type { PulumiRequestBuilder } from '../types';

/**
 * The request builder of every organization operation.
 *
 * The map is the single place that maps an operation to its endpoint, so the
 * description of an operation and its request can never drift apart.
 */
export const organizationRequestBuilders: Record<string, PulumiRequestBuilder> = {
	get: getOrganizationRequest,
	getMetadata: getOrganizationMetadataRequest,
	listMembers: listOrganizationMembersRequest,
};

export { getOrganizationRequest } from './getOrganization';
export { getOrganizationMetadataRequest } from './getOrganizationMetadata';
export { listOrganizationMembersRequest } from './listOrganizationMembers';
