import { createStackRequest } from './createStack';
import { deleteStackRequest } from './deleteStack';
import { exportStackRequest } from './exportStack';
import { getLatestStackMetadataRequest } from './getLatestStackMetadata';
import { getLatestStackResourcesRequest } from './getLatestStackResources';
import { getLatestStackUpdateRequest } from './getLatestStackUpdate';
import { getStackOutputsRequest } from './getStackOutputs';
import { getStackRequest } from './getStack';
import { importStackRequest } from './importStack';
import type { PulumiRequestBuilder } from '../types';

/**
 * The request builder of every stack operation.
 *
 * The map is the single place that maps an operation to its endpoint, so the
 * description of an operation and its request can never drift apart.
 */
export const stackRequestBuilders: Record<string, PulumiRequestBuilder> = {
	create: createStackRequest,
	get: getStackRequest,
	delete: deleteStackRequest,
	export: exportStackRequest,
	import: importStackRequest,
	getOutputs: getStackOutputsRequest,
	getLatestResources: getLatestStackResourcesRequest,
	getLatestMetadata: getLatestStackMetadataRequest,
	getLatestUpdate: getLatestStackUpdateRequest,
};

export { createStackRequest } from './createStack';
export { getStackRequest } from './getStack';
export { deleteStackRequest } from './deleteStack';
export { exportStackRequest } from './exportStack';
export { importStackRequest } from './importStack';
export { getStackOutputsRequest } from './getStackOutputs';
export { getLatestStackResourcesRequest } from './getLatestStackResources';
export { getLatestStackMetadataRequest } from './getLatestStackMetadata';
export { getLatestStackUpdateRequest } from './getLatestStackUpdate';
