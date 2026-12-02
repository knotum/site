import createClient, { type Client, type ClientOptions } from "openapi-fetch";

import type { paths } from "./schema";

export type { components, operations, paths } from "./schema";
export type { Middleware } from "openapi-fetch";

/** A client for the knotum API: every path, parameter, body and response is typed by the vendored contract. */
export type KnotumApiClient = Client<paths>;

/**
 * openapi-fetch's client options with a required `baseUrl` (the knotum API's origin, without `/api/v1`). `fetch`,
 * `headers` and the rest pass through; authentication is added per client with `client.use(middleware)`.
 */
export type KnotumApiClientOptions = ClientOptions & { baseUrl: string };

export function createKnotumApiClient(
  options: KnotumApiClientOptions,
): KnotumApiClient {
  return createClient<paths>(options);
}

export {
  createServiceTokenSource,
  SERVICE_TOKEN_MARGIN_MS,
  type ClientCredentials,
  type ServiceTokenSource,
} from "./service-token";
