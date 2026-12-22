import type { INodeProperties } from 'n8n-workflow';

/**
 * Description of the Pulumi stack tag resource.
 *
 * The operation selector lists the stack tag operations this node supports.
 * An operation is only listed here once its request builder exists, so the
 * editor never offers an operation that the node cannot execute.
 */
const stackTagProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		default: 'add',
		displayOptions: {
			show: {
				resource: ['stackTag'],
			},
		},
		options: [
			{
				name: 'Add',
				value: 'add',
				description: 'Create a new tag on a stack',
				action: 'Add a stack tag',
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Remove a specific tag from a stack',
				action: 'Delete a stack tag',
			},
			{
				name: 'Replace All',
				value: 'replaceAll',
				description: 'Replace all tags on a stack with the provided set',
				action: 'Replace all tags on a stack',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Update the value of an existing tag on a stack',
				action: 'Update a stack tag',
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
				resource: ['stackTag'],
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
				resource: ['stackTag'],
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
				resource: ['stackTag'],
			},
		},
		description: 'Name of the stack',
	},

	// ----------------------------------
	//   stackTag:replaceAll
	// ----------------------------------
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
				resource: ['stackTag'],
				operation: ['replaceAll'],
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
		description:
			'Complete set of tags to set on the stack. Any existing tag not listed here is removed. Built-in tags with the pulumi:, gitHub:, and vcs: prefixes are managed by Pulumi and should be included unchanged.',
	},

	// ----------------------------------
	//  stackTag:add / update / delete
	// ----------------------------------
	{
		displayName: 'Tag Name',
		name: 'tagName',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. environment',
		displayOptions: {
			show: {
				resource: ['stackTag'],
				operation: ['add', 'update', 'delete'],
			},
		},
		description: 'Name of the tag',
	},
	{
		displayName: 'Value',
		name: 'value',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. prod',
		displayOptions: {
			show: {
				resource: ['stackTag'],
				operation: ['add', 'update'],
			},
		},
		description: 'Value of the tag',
	},
];

export const stackTagDescription = stackTagProperties;
