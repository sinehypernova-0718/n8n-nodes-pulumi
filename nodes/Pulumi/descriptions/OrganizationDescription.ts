import type { INodeProperties } from 'n8n-workflow';

/**
 * Description of the Pulumi organization resource.
 *
 * The operation selector lists the organization operations this node
 * supports. An operation is only listed here once its request builder exists,
 * so the editor never offers an operation that the node cannot execute.
 */
const organizationProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		default: 'get',
		displayOptions: {
			show: {
				resource: ['organization'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get detailed information about an organization',
				action: 'Get an organization',
			},
			{
				name: 'Get Metadata',
				value: 'getMetadata',
				description: 'Get the metadata of an organization',
				action: 'Get organization metadata',
			},
			{
				name: 'List Members',
				value: 'listMembers',
				description: 'List the members of an organization',
				action: 'List organization members',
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
				resource: ['organization'],
			},
		},
		description: 'Name of the organization',
	},

	// ----------------------------------
	//      organization:listMembers
	// ----------------------------------
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		displayOptions: {
			show: {
				resource: ['organization'],
				operation: ['listMembers'],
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
				resource: ['organization'],
				operation: ['listMembers'],
				returnAll: [false],
			},
		},
		description: 'Max number of results to return',
	},
	{
		displayName: 'Include Suspended Members',
		name: 'includeSuspended',
		type: 'boolean',
		default: false,
		displayOptions: {
			show: {
				resource: ['organization'],
				operation: ['listMembers'],
			},
		},
		description:
			'Whether to include suspended members in the result. Requires organization admin privileges; ignored for other callers.',
	},
	{
		displayName: 'Member Type',
		name: 'type',
		type: 'options',
		default: 'frontend',
		displayOptions: {
			show: {
				resource: ['organization'],
				operation: ['listMembers'],
			},
		},
		options: [
			{
				name: 'Frontend',
				value: 'frontend',
				description: 'Members registered in the Pulumi Service frontend',
			},
			{
				name: 'Backend',
				value: 'backend',
				description: 'Members known to the identity-provider backend',
			},
			{
				name: 'Service Principal',
				value: 'service-principal',
				description: "The organization's service principals, other than those that act for a team",
			},
		],
		description: 'Kind of member list to retrieve. Defaults to Frontend when unset.',
	},
];

export const organizationDescription = organizationProperties;
