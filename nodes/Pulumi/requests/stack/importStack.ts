import { NodeOperationError, type IDataObject, type IExecuteFunctions } from 'n8n-workflow';
import { readJsonParameter, readStackBasePath } from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Build the request that imports a deployment state snapshot into a stack.
 *
 * The deployment must be a complete untyped deployment object in the same
 * format returned by the Export operation. Secret values are stored in the
 * form they are sent in.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `POST /api/stacks/{orgName}/{projectName}/{stackName}/import`.
 */
export async function importStackRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	const deployment = readJsonParameter(this, itemIndex, 'deployment', 'Deployment', {
		required: true,
		expected: 'object',
	});

	const body: IDataObject = { deployment: deployment as IDataObject };

	const version = this.getNodeParameter('version', itemIndex, 0) as number;
	if (typeof version === 'number' && Number.isSafeInteger(version) && version > 0) {
		body.version = version;
	}

	const features = readJsonParameter(this, itemIndex, 'features', 'Features', {
		expected: 'array',
	});
	if (features !== undefined) {
		if (!(features as unknown[]).every((feature) => typeof feature === 'string')) {
			throw new NodeOperationError(this.getNode(), 'Features must be a JSON array of strings', {
				itemIndex,
			});
		}
		body.features = features;
	}

	return {
		method: 'POST',
		path: `${readStackBasePath(this, itemIndex)}/import`,
		body,
	};
}
