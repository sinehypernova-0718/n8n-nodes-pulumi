import { NodeOperationError, type IDataObject, type IExecuteFunctions } from 'n8n-workflow';

/**
 * Whether a value is a plain JSON object.
 */
export function isPlainObject(value: unknown): value is IDataObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Read a required string parameter and return it trimmed.
 *
 * @param ctx Execution context of the node.
 * @param itemIndex Index of the input item the parameter belongs to.
 * @param parameterName Name of the parameter.
 * @param label Human-readable label used in error messages.
 */
export function readRequiredString(
	ctx: IExecuteFunctions,
	itemIndex: number,
	parameterName: string,
	label: string,
): string {
	const value = ctx.getNodeParameter(parameterName, itemIndex, '');

	if (typeof value !== 'string' || value.trim() === '') {
		throw new NodeOperationError(ctx.getNode(), `${label} is required`, {
			itemIndex,
			description: `Enter a non-empty ${label.toLowerCase()} in the node parameters.`,
		});
	}

	return value.trim();
}

/**
 * Read an optional string parameter. Whitespace-only and empty values are
 * treated as "not set".
 *
 * @param ctx Execution context of the node.
 * @param itemIndex Index of the input item the parameter belongs to.
 * @param parameterName Name of the parameter.
 * @param fallback Value returned when the parameter is not configured.
 */
export function readOptionalString(
	ctx: IExecuteFunctions,
	itemIndex: number,
	parameterName: string,
	fallback = '',
): string | undefined {
	const value = ctx.getNodeParameter(parameterName, itemIndex, fallback);

	if (typeof value !== 'string') {
		return undefined;
	}

	const trimmed = value.trim();
	return trimmed === '' ? undefined : trimmed;
}

/**
 * Read a boolean parameter.
 *
 * @param ctx Execution context of the node.
 * @param itemIndex Index of the input item the parameter belongs to.
 * @param parameterName Name of the parameter.
 */
export function readBoolean(
	ctx: IExecuteFunctions,
	itemIndex: number,
	parameterName: string,
): boolean {
	const value = ctx.getNodeParameter(parameterName, itemIndex, false);
	return value === true;
}

/**
 * Read a positive whole number parameter.
 *
 * @param ctx Execution context of the node.
 * @param itemIndex Index of the input item the parameter belongs to.
 * @param parameterName Name of the parameter.
 * @param label Human-readable label used in error messages.
 * @param fallback Value returned when the parameter is not configured.
 */
export function readPositiveInteger(
	ctx: IExecuteFunctions,
	itemIndex: number,
	parameterName: string,
	label: string,
	fallback: number,
): number {
	const value = ctx.getNodeParameter(parameterName, itemIndex, fallback);

	if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
		throw new NodeOperationError(ctx.getNode(), `${label} must be a positive whole number`, {
			itemIndex,
		});
	}

	return value;
}

/**
 * Parse a JSON parameter value into an object or array.
 *
 * The value can already be an object (the editor sometimes stores parsed
 * JSON) or a JSON string. `undefined`, `null`, and empty strings count as
 * "not set".
 *
 * @param ctx Execution context of the node.
 * @param value The parameter value to parse.
 * @param label Human-readable label used in error messages.
 * @param itemIndex Index of the input item the parameter belongs to.
 * @param expected Expected shape of the parsed value.
 */
export function parseJsonParameter(
	ctx: IExecuteFunctions,
	value: unknown,
	label: string,
	itemIndex: number,
	expected: 'object' | 'array' | 'any' = 'object',
): unknown {
	let parsed: unknown = value;

	if (typeof parsed === 'string') {
		const trimmed = parsed.trim();
		if (trimmed === '') {
			return undefined;
		}

		try {
			parsed = JSON.parse(trimmed);
		} catch {
			throw new NodeOperationError(ctx.getNode(), `${label} is not valid JSON`, {
				itemIndex,
				description: 'Enter a valid JSON value for this field.',
			});
		}
	}

	if (parsed === undefined || parsed === null) {
		return undefined;
	}

	if (expected === 'object' && !isPlainObject(parsed)) {
		throw new NodeOperationError(ctx.getNode(), `${label} must be a JSON object`, {
			itemIndex,
			description: 'Enter an object in JSON format, for example {"key": "value"}.',
		});
	}

	if (expected === 'array' && !Array.isArray(parsed)) {
		throw new NodeOperationError(ctx.getNode(), `${label} must be a JSON array`, {
			itemIndex,
			description: 'Enter an array in JSON format, for example ["item1", "item2"].',
		});
	}

	return parsed;
}

/**
 * Read and parse a JSON parameter.
 *
 * @param ctx Execution context of the node.
 * @param itemIndex Index of the input item the parameter belongs to.
 * @param parameterName Name of the parameter.
 * @param label Human-readable label used in error messages.
 * @param options Whether the parameter is required and the expected shape.
 */
export function readJsonParameter(
	ctx: IExecuteFunctions,
	itemIndex: number,
	parameterName: string,
	label: string,
	options: { required?: boolean; expected?: 'object' | 'array' | 'any' } = {},
): unknown {
	const value = ctx.getNodeParameter(parameterName, itemIndex, '');
	const parsed = parseJsonParameter(ctx, value, label, itemIndex, options.expected ?? 'object');

	if (options.required && parsed === undefined) {
		throw new NodeOperationError(ctx.getNode(), `${label} is required`, {
			itemIndex,
			description: `Provide a non-empty ${label.toLowerCase()} in the node parameters.`,
		});
	}

	return parsed;
}

/**
 * Read a fixedCollection of tag name/value entries into a plain object.
 *
 * The editor stores a multi-value fixed collection as
 * `{ tag: [{ name, value }, ...] }`. An empty collection yields an empty
 * object, so callers can distinguish "no tags" from "tags were removed".
 *
 * @param ctx Execution context of the node.
 * @param itemIndex Index of the input item the parameter belongs to.
 * @param parameterName Name of the fixedCollection parameter.
 * @param label Human-readable label used in error messages.
 */
export function readTagEntries(
	ctx: IExecuteFunctions,
	itemIndex: number,
	parameterName: string,
	label: string,
): Record<string, string> {
	const raw = ctx.getNodeParameter(parameterName, itemIndex, {});

	const tags: Record<string, string> = {};
	const rawObject = raw as IDataObject;
	const entries = isPlainObject(rawObject) ? rawObject.tag : undefined;
	if (!Array.isArray(entries)) {
		return tags;
	}

	const seen = new Set<string>();
	for (const entry of entries) {
		if (!isPlainObject(entry)) {
			throw new NodeOperationError(ctx.getNode(), `${label} contains an invalid tag entry`, {
				itemIndex,
			});
		}

		const name = entry.name;
		if (typeof name !== 'string' || name.trim() === '') {
			throw new NodeOperationError(ctx.getNode(), `${label} contains a tag without a name`, {
				itemIndex,
			});
		}

		const tagName = name.trim();
		if (seen.has(tagName)) {
			throw new NodeOperationError(ctx.getNode(), `${label} contains a duplicate tag name`, {
				itemIndex,
			});
		}

		seen.add(tagName);
		tags[tagName] = typeof entry.value === 'string' ? entry.value : String(entry.value ?? '');
	}

	return tags;
}

/**
 * Build the encoded path of an organization endpoint.
 *
 * @param ctx Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 */
export function readOrganizationBasePath(ctx: IExecuteFunctions, itemIndex: number): string {
	const orgName = readRequiredString(ctx, itemIndex, 'orgName', 'Organization name');
	return `/api/orgs/${encodeURIComponent(orgName)}`;
}

/**
 * Build the encoded path of a stack endpoint.
 *
 * @param ctx Execution context of the node.
 * @param itemIndex Index of the input item the request belongs to.
 */
export function readStackBasePath(ctx: IExecuteFunctions, itemIndex: number): string {
	const orgName = readRequiredString(ctx, itemIndex, 'orgName', 'Organization name');
	const projectName = readRequiredString(ctx, itemIndex, 'projectName', 'Project name');
	const stackName = readRequiredString(ctx, itemIndex, 'stackName', 'Stack name');
	return `/api/stacks/${encodeURIComponent(orgName)}/${encodeURIComponent(projectName)}/${encodeURIComponent(stackName)}`;
}
