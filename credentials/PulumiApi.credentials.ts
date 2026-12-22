import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	Icon,
	INodeProperties,
} from 'n8n-workflow';

export class PulumiApi implements ICredentialType {
	name = 'pulumiApi';

	displayName = 'Pulumi API';

	// Themed icon form: n8n expects a light and a dark variant. The official
	// Pulumi logo mark ships a light and a dark file; both render the same
	// colored logomark and are theme-neutral. The paths are relative to this
	// file (credentials/).
	icon: Icon = { light: 'file:../icons/pulumi.svg', dark: 'file:../icons/pulumi.dark.svg' };

	documentationUrl = 'https://www.pulumi.com/docs/administration/concepts/access-tokens/';

	properties: INodeProperties[] = [
		{
			displayName: 'Access Token',
			name: 'accessToken',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Pulumi Cloud access token. Create one at https://app.pulumi.com/account/tokens. It is sent as `Authorization: token <token>`.',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://api.pulumi.com',
			placeholder: 'https://api.pulumi.com',
			required: true,
			description:
				'Base URL of the Pulumi Cloud REST API. Keep the default for Pulumi Cloud, or use the API endpoint of your self-hosted Pulumi Cloud instance (for example https://api.pulumi.example.com). A trailing slash is tolerated.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=token {{$credentials.accessToken}}',
				Accept: 'application/vnd.pulumi+8',
				'Content-Type': 'application/json',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			// Normalize a trailing slash so the test URL is well-formed even when
			// the user kept the slash of the base URL.
			baseURL: '={{ ($credentials.baseUrl || "https://api.pulumi.com").replace(/\\/+$/, "") }}',
			url: '/api/user',
			method: 'GET',
		},
		rules: [
			{
				type: 'responseCode',
				properties: {
					value: 401,
					message:
						'Pulumi rejected the access token (HTTP 401). The token is missing, invalid, expired, or revoked. Create a new token at https://app.pulumi.com/account/tokens and update the credential.',
				},
			},
			{
				type: 'responseCode',
				properties: {
					value: 403,
					message:
						'Pulumi denied access (HTTP 403). The token is valid but does not have permission to read the user profile. Check the permissions of the token in Pulumi Cloud.',
				},
			},
			{
				type: 'responseCode',
				properties: {
					value: 404,
					message:
						'Pulumi returned HTTP 404 for the credential test. Verify that the Base URL points at a Pulumi Cloud REST API endpoint (https://api.pulumi.com for Pulumi Cloud, or the API endpoint of a self-hosted instance).',
				},
			},
			{
				type: 'responseCode',
				properties: {
					value: 429,
					message:
						'Pulumi or its identity provider rate-limited the request (HTTP 429). Wait a moment and test again.',
				},
			},
			{
				type: 'responseCode',
				properties: {
					value: 503,
					message:
						"Pulumi's identity provider is temporarily unavailable (HTTP 503). Wait a moment and test again.",
				},
			},
			{
				type: 'responseCode',
				properties: {
					value: 504,
					message:
						"Timed out contacting Pulumi's identity provider (HTTP 504). Wait a moment and test again.",
				},
			},
		],
	};
}
