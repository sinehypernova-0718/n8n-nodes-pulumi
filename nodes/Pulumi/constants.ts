/**
 * Shared constants of the Pulumi node.
 */

/** Name of the credential that holds the Pulumi access token and base URL. */
export const PULUMI_CREDENTIAL_TYPE = 'pulumiApi';

/** Name of the credential that holds the Pulumi OAuth2 token exchange inputs. */
export const PULUMI_OAUTH2_CREDENTIAL_TYPE = 'pulumiOAuth2Api';

/** Default base URL of the Pulumi Cloud REST API. */
export const DEFAULT_PULUMI_API_URL = 'https://api.pulumi.com';

/** Timeout of a single Pulumi API request, in milliseconds. */
export const REQUEST_TIMEOUT_MS = 30_000;

/** Default number of list results returned when Return All is disabled. */
export const DEFAULT_LIST_LIMIT = 50;

/**
 * Safety ceiling on the number of continuation-token pages a single read may
 * fetch. The list endpoints paginate with an opaque continuation token, so
 * the bound caps a Return All read and keeps a malformed or hostile response
 * from looping forever.
 */
export const MAX_PAGINATION_PAGES = 1_000;
