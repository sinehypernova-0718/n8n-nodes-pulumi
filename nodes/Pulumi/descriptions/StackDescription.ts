import type { INodeProperties } from 'n8n-workflow';

/**
 * Description of the Pulumi stack resource.
 *
 * The operation selector lists the stack operations this node supports. An
 * operation is only listed here once its request builder exists, so the
 * editor never offers an operation that the node cannot execute.
 */
const stackProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		default: 'get',
		displayOptions: {
			show: {
				resource: ['stack'],
			},
		},
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Create a new stack within a project',
				action: 'Create a stack',
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete a stack',
				action: 'Delete a stack',
			},
			{
				name: 'Export',
				value: 'export',
				description: 'Export the current state of a stack',
				action: 'Export the state of a stack',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get detailed information about a stack',
				action: 'Get a stack',
			},
			{
				name: 'Get Latest Metadata',
				value: 'getLatestMetadata',
				description: 'Get the metadata of a stack',
				action: 'Get the metadata of a stack',
			},
			{
				name: 'Get Latest Resources',
				value: 'getLatestResources',
				description: 'Get the resources managed by a stack from the most recent update',
				action: 'Get the latest resources of a stack',
			},
			{
				name: 'Get Latest Update',
				value: 'getLatestUpdate',
				description: 'Get information about the most recent update to a stack',
				action: 'Get the latest update of a stack',
			},
			{
				name: 'Get Outputs',
				value: 'getOutputs',
				description: 'Get the outputs of a stack',
				action: 'Get the outputs of a stack',
			},
			{
				name: 'Import',
				value: 'import',
				description: 'Import a deployment state snapshot into a stack',
				action: 'Import state into a stack',
			},
		],
	},
	{
		displayName: 'Organization Name',
		name: 'orgName',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. my-org',
		displayOptions: {
			show: {
				resource: ['stack'],
			},
		},
		description: 'Name of the organization that owns the stack',
	},
	{
		displayName: 'Project Name',
		name: 'projectName',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. my-project',
		displayOptions: {
			show: {
				resource: ['stack'],
			},
		},
		description: 'Name of the project that contains the stack',
	},
	{
		displayName: 'Stack Name',
		name: 'stackName',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. production',
		displayOptions: {
			show: {
				resource: ['stack'],
			},
		},
		description: 'Name of the stack',
	},

	// ----------------------------------
	//        stack:create
	// ----------------------------------
	{
		displayName: 'Environment',
		name: 'environment',
		type: 'string',
		default: '',
		placeholder: 'e.g. my-project/dev',
		displayOptions: {
			show: {
				resource: ['stack'],
				operation: ['create'],
			},
		},
		description:
			'Reference to the ESC environment to use as stack configuration. Must not already exist when combined with Create Managed Environment.',
	},
	{
		displayName: 'Create Managed Environment',
		name: 'createManagedEnvironment',
		type: 'boolean',
		default: false,
		displayOptions: {
			show: {
				resource: ['stack'],
				operation: ['create'],
			},
		},
		description: 'Whether the service should create an ESC environment that the stack manages',
	},
	{
		displayName: 'Tags',
		name: 'tags',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		placeholder: 'Add Tag',
		default: {},
		displayOptions: {
			show: {
				resource: ['stack'],
				operation: ['create'],
			},
		},
		options: [
			{
				displayName: 'Tag',
				name: 'tag',
				values: [
					{
						displayName: 'Name',
						name: 'name',
						type: 'string',
						default: '',
						description: 'Tag name',
					},
					{
						displayName: 'Value',
						name: 'value',
						type: 'string',
						default: '',
						description: 'Tag value',
					},
				],
			},
		],
		description: 'Optional set of tags to apply to the stack',
	},
	{
		displayName: 'Teams',
		name: 'teams',
		type: 'json',
		default: '',
		placeholder: '["platform","sre"]',
		displayOptions: {
			show: {
				resource: ['stack'],
				operation: ['create'],
			},
		},
		description: 'Optional set of team names to assign to the stack, as a JSON array of strings',
	},
	{
		displayName: 'Initial State',
		name: 'state',
		type: 'json',
		default: '',
		placeholder: '{"version":3,"deployment":{}}',
		displayOptions: {
			show: {
				resource: ['stack'],
				operation: ['create'],
			},
		},
		description:
			'Optional initial deployment state, as a JSON object. Usually left empty when creating a new stack.',
	},

	// ----------------------------------
	//        stack:delete
	// ----------------------------------
	{
		displayName: 'Force',
		name: 'force',
		type: 'boolean',
		default: false,
		displayOptions: {
			show: {
				resource: ['stack'],
				operation: ['delete'],
			},
		},
		description:
			'Whether to force deletion even if the stack still has resources. By default the stack must have no resources remaining.',
	},

	// ----------------------------------
	//        stack:import
	// ----------------------------------
	{
		displayName: 'Deployment',
		name: 'deployment',
		type: 'json',
		required: true,
		default: '',
		placeholder: '{"version":3,"deployment":{}}',
		displayOptions: {
			show: {
				resource: ['stack'],
				operation: ['import'],
			},
		},
		description:
			'The deployment state snapshot to import, in the same format returned by the Export operation',
	},
	{
		displayName: 'Version',
		name: 'version',
		type: 'number',
		default: 0,
		typeOptions: {
			minValue: 0,
		},
		displayOptions: {
			show: {
				resource: ['stack'],
				operation: ['import'],
			},
		},
		description:
			'Schema version of the encoded deployment. Leave at 0 to let Pulumi use its default.',
	},
	{
		displayName: 'Features',
		name: 'features',
		type: 'json',
		default: '',
		placeholder: '["secrets"]',
		displayOptions: {
			show: {
				resource: ['stack'],
				operation: ['import'],
			},
		},
		description: 'Optional list of deployment features, as a JSON array of strings',
	},

	// ----------------------------------
	//      stack:getOutputs
	// ----------------------------------
	{
		displayName: 'Reading Update ID',
		name: 'readingUpdateID',
		type: 'string',
		default: '',
		displayOptions: {
			show: {
				resource: ['stack'],
				operation: ['getOutputs'],
			},
		},
		description:
			'ID of the update reading these outputs. Leave empty to read the outputs of the most recent completed update.',
	},
];

export const stackDescription = stackProperties;
