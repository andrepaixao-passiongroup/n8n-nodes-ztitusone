import type {
	IDataObject,
	IExecuteFunctions,
	IHookFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

export const CREDENTIAL_NAME = 'zTitusOneApi';

export const DEFAULT_BASE_URL = 'https://z.titusone.pt';

type Context = IExecuteFunctions | IHookFunctions | ILoadOptionsFunctions;

/** Builds `https://<base>/instances/<id>/token/<token>` from the credentials. */
export async function getInstanceUrl(this: Context): Promise<string> {
	const credentials = await this.getCredentials(CREDENTIAL_NAME);
	const baseUrl = String(credentials.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
	const instanceId = encodeURIComponent(String(credentials.instanceId ?? '').trim());
	const token = encodeURIComponent(String(credentials.token ?? '').trim());
	return `${baseUrl}/instances/${instanceId}/token/${token}`;
}

/**
 * Sends a request to a route of the Z·TitusOne instance API. The `Client-Token`
 * header is added by the credential.
 */
export async function zTitusOneApiRequest(
	this: Context,
	method: IHttpRequestMethods,
	route: string,
	body?: IDataObject,
	qs?: IDataObject,
	itemIndex?: number,
): Promise<IDataObject | IDataObject[]> {
	const options: IHttpRequestOptions = {
		method,
		url: `${await getInstanceUrl.call(this)}${route}`,
		headers: { Accept: 'application/json' },
		json: true,
	};
	if (body !== undefined) options.body = body;
	if (qs !== undefined) options.qs = qs;

	try {
		return (await this.helpers.httpRequestWithAuthentication.call(
			this,
			CREDENTIAL_NAME,
			options,
		)) as IDataObject | IDataObject[];
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex });
	}
}

/** Reads every page of a paginated list route (`page` and `pageSize` query parameters). */
export async function zTitusOneApiRequestAllItems(
	this: Context,
	route: string,
	returnAll: boolean,
	limit: number,
	itemIndex?: number,
): Promise<IDataObject[]> {
	const results: IDataObject[] = [];
	const pageSize = returnAll ? 100 : Math.min(Math.max(limit, 1), 100);
	let page = 1;

	for (;;) {
		const response = await zTitusOneApiRequest.call(
			this,
			'GET',
			route,
			undefined,
			{ page, pageSize },
			itemIndex,
		);
		const items = Array.isArray(response) ? response : [];
		results.push(...items);
		if (!returnAll && results.length >= limit) return results.slice(0, limit);
		if (items.length < pageSize) return results;
		page++;
	}
}

/** Turns "351912345678, 351934567890" (or a list) into ["351912345678", "351934567890"]. */
export function toPhoneList(value: unknown): string[] {
	const list = Array.isArray(value) ? value : String(value ?? '').split(/[\s,;]+/);
	return list.map((phone) => String(phone).trim()).filter((phone) => phone !== '');
}
