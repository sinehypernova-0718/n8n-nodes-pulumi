import type { IDataObject, IExecuteFunctions, IHttpRequestMethods } from 'n8n-workflow';

/**
 * A Pulumi API request, as the request builders describe it.
 *
 * The path is relative to the base URL of the credential and starts with
 * `/api/`. The request is sent through the shared transport
 * `pulumiApiRequest`, which owns authentication and the error surface.
 */
export interface PulumiRequest {
	/** HTTP method of the request */
	method: IHttpRequestMethods;
	/** Path of the endpoint, relative to the configured base URL */
	path: string;
	/** Query parameters, omitted entirely when the endpoint takes none */
	qs?: IDataObject;
	/** JSON request body, omitted entirely when the endpoint takes none */
	body?: IDataObject;
}

/**
 * A request builder of a resource.
 *
 * The signature that every entry of a resource-level registry implements, so
 * the description of an operation and its request resolve through the same
 * map.
 */
export type PulumiRequestBuilder = (
	this: IExecuteFunctions,
	itemIndex: number,
) => Promise<PulumiRequest>;
