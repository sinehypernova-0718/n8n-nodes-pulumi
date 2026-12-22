import type { INodeProperties } from 'n8n-workflow';

/**
 * Description of the Pulumi user resource.
 *
 * The operation selector lists the user operations this node supports. An
 * operation is only listed here once its request builder exists, so the
 * editor never offers an operation that the node cannot execute.
 */
const userProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		default: 'getCurrentUser',
		displayOptions: {
			show: {
				resource: ['user'],
			},
		},
		options: [
			{
				name: 'Get Current User',
				value: 'getCurrentUser',
				description: "Get the authenticated user's profile",
				action: 'Get the current user',
			},
			{
				name: 'List Stacks',
				value: 'listStacks',
				description: 'List the stacks accessible to the authenticated user',
				action: 'List the stacks of the current user',
			},
		],
	},

	// ----------------------------------
	//        user:listStacks
	// ----------------------------------
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		displayOptions: {
			show: {
				resource: ['user'],
				operation: ['listStacks'],
			},
		},
		description: 'Whether to return all results or only up to a given limit',
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		default: 50,
		typeOptions: {
			minValue: 1,
		},
		displayOptions: {
			show: {
				resource: ['user'],
				operation: ['listStacks'],
				returnAll: [false],
			},
		},
		description: 'Max number of results to return',
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: {
			show: {
				resource: ['user'],
				operation: ['listStacks'],
			},
		},
		options: [
			{
				displayName: 'Organization',
				name: 'organization',
				type: 'string',
				default: '',
				description: 'Filter stacks to those owned by this organization',
			},
			{
				displayName: 'Project',
				name: 'project',
				type: 'string',
				default: '',
				description: 'Filter stacks to those in this project',
			},
			{
				displayName: 'Role ID',
				name: 'roleID',
				type: 'string',
				default: '',
				description: 'List stacks only using this custom role',
			},
			{
				displayName: 'Tag Name',
				name: 'tagName',
				type: 'string',
				default: '',
				description: 'Filter stacks by tag name (use with Tag Value for an exact match)',
			},
			{
				displayName: 'Tag Value',
				name: 'tagValue',
				type: 'string',
				default: '',
				description: 'Filter stacks by tag value (requires Tag Name)',
			},
		],
	},
];

export const userDescription = userProperties;
