import type { IExecuteFunctions } from 'n8n-workflow';
import { readStackBasePath, readTagEntries } from '../../shared/parameterParsing';
import type { PulumiRequest } from '../types';

/**
 * Build the request that replaces all tags on a stack.
 *
 * The body is the complete tag map: any existing tag not included in the
 * request is removed. Built-in tags with the `pulumi:`, `gitHub:`, and `vcs:`
 * prefixes are managed by Pulumi and should be included unchanged.
 *
 * @param this Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 * @returns The request for `PATCH /api/stacks/{orgName}/{projectName}/{stackName}/tags`.
 */
export async function replaceAllStackTagsRequest(
	this: IExecuteFunctions,
	itemIndex: number,
): Promise<PulumiRequest> {
	const tags = readTagEntries(this, itemIndex, 'tags', 'Tags');

	return {
		method: 'PATCH',
		path: `${readStackBasePath(this, itemIndex)}/tags`,
		body: tags,
	};
}
