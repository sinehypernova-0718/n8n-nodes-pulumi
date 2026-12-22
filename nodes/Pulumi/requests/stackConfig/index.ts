import { deleteStackConfigRequest } from './deleteStackConfig';
import { getStackConfigRequest } from './getStackConfig';
import { updateStackConfigRequest } from './updateStackConfig';
import type { PulumiRequestBuilder } from '../types';

/**
 * The request builder of every stack config operation.
 *
 * The map is the single place that maps an operation to its endpoint, so the
 * description of an operation and its request can never drift apart.
 */
export const stackConfigRequestBuilders: Record<string, PulumiRequestBuilder> = {
	get: getStackConfigRequest,
	update: updateStackConfigRequest,
	delete: deleteStackConfigRequest,
};

export { getStackConfigRequest } from './getStackConfig';
export { updateStackConfigRequest } from './updateStackConfig';
export { deleteStackConfigRequest } from './deleteStackConfig';
