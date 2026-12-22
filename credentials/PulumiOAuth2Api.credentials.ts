import type { ICredentialTestRequest, ICredentialType, Icon, INodeProperties } from 'n8n-workflow';

/**
 * Pulumi OAuth2 (token exchange) credential.
 *
 * The Pulumi Cloud REST API authenticates requests with access tokens only
 * (`Authorization: token <token>`). Its OAuth2 surface is the OAuth Token
 * Exchange endpoint, which exchanges an external OIDC identity token for a
 * short-lived Pulumi access token (RFC 8693, see
 * https://www.pulumi.com/docs/reference/cloud-rest-api/oauth-token-exchange/).
 *
 * This credential stores the inputs of that exchange. The shared transport
 * performs the exchange before every request and authenticates the request
 * with the issued access token, so no long-lived credential is needed.
 *
 * This credential is experimental: Pulumi documents no browser-based OAuth2
 * authorization flow for the REST API, and the exchanged tokens are
 * short-lived, so the exchange runs on every request instead of reusing a
 * session.
 */
export class PulumiOAuth2Api implements ICredentialType {
	name = 'pulumiOAuth2Api';

	displayName = 'Pulumi OAuth2 API';

	// Themed icon form: n8n expects a light and a dark variant. The official
	// Pulumi logo mark ships a light and a dark file; both render the same
	// colored logomark and are theme-neutral. The paths are relative to this
	// file (credentials/).
	icon: Icon = { light: 'file:../icons/pulumi.svg', dark: 'file:../icons/pulumi.dark.svg' };

	documentationUrl = 'https://www.pulumi.com/docs/reference/cloud-rest-api/oauth-token-exchange/';

	properties: INodeProperties[] = [
		{
			displayName: 'Organization',
			name: 'organization',
			type: 'string',
			default: '',
			placeholder: 'e.g. my-org',
			required: true,
			description:
				'Name of the organization the exchanged token acts for. Used as the audience URN urn:pulumi:org:<organization>.',
		},
		{
			displayName: 'Subject Token',
			name: 'subjectToken',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'The OIDC identity token (id_token) issued by the external identity provider. It is exchanged for a short-lived Pulumi access token on every request and is never logged.',
		},
		{
			displayName: 'Requested Token Type',
			name: 'requestedType',
			type: 'options',
			default: 'urn:pulumi:token-type:access_token:organization',
			required: true,
			options: [
				{
					name: 'Organization',
					value: 'urn:pulumi:token-type:access_token:organization',
					description: 'An organization access token. Scope must be empty or admin.',
				},
				{
					name: 'Personal',
					value: 'urn:pulumi:token-type:access_token:personal',
					description: 'A personal access token. Scope is required (user:<login>).',
				},
				{
					name: 'Runner',
					value: 'urn:pulumi:token-type:access_token:runner',
					description: 'A runner access token. Scope is required (runner:<name>).',
				},
				{
					name: 'Team',
					value: 'urn:pulumi:token-type:access_token:team',
					description: 'A team access token. Scope is required (team:<name>).',
				},
			],
			description: 'Kind of Pulumi access token to request from the exchange',
		},
		{
			displayName: 'Scope',
			name: 'scope',
			type: 'string',
			default: '',
			placeholder: 'e.g. team:OPS_AUTOMATIONS',
			description:
				'Scope of the requested token. Required for team (team:<name>), personal (user:<login>), and runner (runner:<name>) tokens; must be empty or admin for organization tokens.',
		},
		{
			displayName: 'Expiration',
			name: 'expiration',
			type: 'number',
			default: 7200,
			typeOptions: {
				minValue: 1,
			},
			description: 'Token lifetime in seconds. Defaults to 2 hours (7200 seconds).',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://api.pulumi.com',
			placeholder: 'https://api.pulumi.com',
			required: true,
			description:
				'Base URL of the Pulumi Cloud REST API. Keep the default for Pulumi Cloud, or use the API endpoint of your self-hosted Pulumi Cloud instance. A trailing slash is tolerated.',
		},
	];

	/**
	 * Credential test: perform the OAuth token exchange with the configured
	 * inputs and require a successful response. A `200` with an `access_token`
	 * proves the organization, subject token, requested token type, and scope
	 * are accepted by the exchange endpoint. Because the exchange endpoint
	 * answers `400` for invalid or missing scope and `401` for a rejected
	 * subject token, those responses are mapped to actionable messages.
	 */
	test: ICredentialTestRequest = {
		request: {
			// Normalize a trailing slash so the test URL is well-formed even
			// when the user kept the slash of the base URL.
			baseURL: '={{ ($credentials.baseUrl || "https://api.pulumi.com").replace(/\\/+$/, "") }}',
			url: '/api/oauth/token',
			method: 'POST',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
			body: {
				grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange',
				audience: '={{ "urn:pulumi:org:" + $credentials.organization }}',
				subject_token: '={{ $credentials.subjectToken }}',
				subject_token_type: 'urn:ietf:params:oauth:token-type:id_token',
				requested_token_type: '={{ $credentials.requestedType }}',
				scope: '={{ $credentials.scope }}',
				expiration: '={{ $credentials.expiration || 7200 }}',
			},
		},
		rules: [
			{
				type: 'responseCode',
				properties: {
					value: 400,
					message:
						'Pulumi rejected the token exchange (HTTP 400). Check the Requested Token Type, the Scope (required for team/personal/runner tokens), and the Organization.',
				},
			},
			{
				type: 'responseCode',
				properties: {
					value: 401,
					message:
						'Pulumi rejected the subject token (HTTP 401). The OIDC identity token is missing, invalid, or expired. Update the Subject Token in the credential.',
				},
			},
			{
				type: 'responseCode',
				properties: {
					value: 404,
					message:
						'Pulumi returned HTTP 404 for the token exchange. Verify that the Base URL points at a Pulumi Cloud REST API endpoint (https://api.pulumi.com for Pulumi Cloud, or the API endpoint of a self-hosted instance).',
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
