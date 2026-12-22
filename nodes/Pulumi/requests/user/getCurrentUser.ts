import type { IExecuteFunctions } from 'n8n-workflow';
import type { PulumiRequest } from '../types';

/**
 * Build the request that gets the authenticated user's profile.
 *
 * @param this Execution context of the node.
 * @returns The request for `GET /api/user`.
 */
export async function getCurrentUserRequest(this: IExecuteFunctions): Promise<PulumiRequest> {
	return {
		method: 'GET',
		path: '/api/user',
	};
}
