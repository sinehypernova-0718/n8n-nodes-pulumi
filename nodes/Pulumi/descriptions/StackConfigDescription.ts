import type { INodeProperties } from 'n8n-workflow';

/**
 * Description of the Pulumi stack config resource.
 *
 * The operation selector lists the stack config operations this node
 * supports. An operation is only listed here once its request builder exists,
 * so the editor never offers an operation that the node cannot execute.
 */
const stackConfigProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		default: 'get',
		displayOptions: {
			show: {
				resource: ['stackConfig'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get the service-managed configuration of a stack',
				action: 'Get the configuration of a stack',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Update the service-managed configuration of a stack',
				action: 'Update the configuration of a stack',
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Remove the service-managed configuration of a stack',
				action: 'Delete the configuration of a stack',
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
				resource: ['stackConfig'],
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
				resource: ['stackConfig'],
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
				resource: ['stackConfig'],
			},
		},
		description: 'Name of the stack',
	},

	// ----------------------------------
	//    stackConfig:update
	// ----------------------------------
	{
		displayName: 'Environment',
		name: 'environment',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. my-project/dev',
		displayOptions: {
			show: {
				resource: ['stackConfig'],
				operation: ['update'],
			},
		},
		description:
			'Reference to the ESC environment to use as stack configuration. The deprecated secretsProvider, encryptedKey, and encryptionSalt fields are not exposed.',
	},
];

export const stackConfigDescription = stackConfigProperties;
