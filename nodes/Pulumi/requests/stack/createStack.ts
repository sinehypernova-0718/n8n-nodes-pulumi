import { NodeOperationError, type IDataObject, type IExecuteFunctions } from 'n8n-workflow';
import {
	readBoolean,
	readJsonParameter,
	readOptionalString,
	readRequiredString,
	readTagEntries,
} from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Build the request that creates a stack within a project in the
 * organization.
 *
 * The optional `config` object only carries the ESC environment reference;
 * the deprecated `secretsProvider`, `encryptedKey`, and `encryptionSalt`
 * fields are intentionally not exposed.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `POST /api/stacks/{orgName}/{projectName}`.
 */
export async function createStackRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	const orgName = readRequiredString(this, itemIndex, 'orgName', 'Organization name');
	const projectName = readRequiredString(this, itemIndex, 'projectName', 'Project name');
	const stackName = readRequiredString(this, itemIndex, 'stackName', 'Stack name');

	const body: IDataObject = { stackName };

	const environment = readOptionalString(this, itemIndex, 'environment');
	if (environment !== undefined) {
		body.config = { environment };
	}

	if (readBoolean(this, itemIndex, 'createManagedEnvironment')) {
		body.createManagedEnvironment = true;
	}

	const tags = readTagEntries(this, itemIndex, 'tags', 'Tags');
	if (Object.keys(tags).length > 0) {
		body.tags = tags;
	}

	const teams = readJsonParameter(this, itemIndex, 'teams', 'Teams', { expected: 'array' });
	if (teams !== undefined) {
		if (!(teams as unknown[]).every((team) => typeof team === 'string')) {
			throw new NodeOperationError(this.getNode(), 'Teams must be a JSON array of team names', {
				itemIndex,
			});
		}
		body.teams = teams;
	}

	const state = readJsonParameter(this, itemIndex, 'state', 'Initial state', {
		expected: 'object',
	});
	if (state !== undefined) {
		body.state = state;
	}

	return {
		method: 'POST',
		path: `/api/stacks/${encodeURIComponent(orgName)}/${encodeURIComponent(projectName)}`,
		body,
	};
}
