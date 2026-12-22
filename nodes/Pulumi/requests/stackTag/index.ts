import { addStackTagRequest } from './addStackTag';
import { deleteStackTagRequest } from './deleteStackTag';
import { replaceAllStackTagsRequest } from './replaceAllStackTags';
import { updateStackTagRequest } from './updateStackTag';
import type { PulumiRequestBuilder } from '../types';

/**
 * The request builder of every stack tag operation.
 *
 * The map is the single place that maps an operation to its endpoint, so the
 * description of an operation and its request can never drift apart.
 */
export const stackTagRequestBuilders: Record<string, PulumiRequestBuilder> = {
	replaceAll: replaceAllStackTagsRequest,
	add: addStackTagRequest,
	update: updateStackTagRequest,
	delete: deleteStackTagRequest,
};

export { replaceAllStackTagsRequest } from './replaceAllStackTags';
export { addStackTagRequest } from './addStackTag';
export { updateStackTagRequest } from './updateStackTag';
export { deleteStackTagRequest } from './deleteStackTag';
