import { listUserStacksRequest } from './listUserStacks';
import { getCurrentUserRequest } from './getCurrentUser';
import type { PulumiRequestBuilder } from '../types';

/**
 * The request builder of every user operation.
 *
 * The map is the single place that maps an operation to its endpoint, so the
 * description of an operation and its request can never drift apart.
 */
export const userRequestBuilders: Record<string, PulumiRequestBuilder> = {
	getCurrentUser: getCurrentUserRequest,
	listStacks: listUserStacksRequest,
};

export { getCurrentUserRequest } from './getCurrentUser';
export { listUserStacksRequest } from './listUserStacks';
