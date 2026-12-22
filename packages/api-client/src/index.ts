/**
 * `@knotum/api-client`: the typed client of the knotum API, server-only. The
 * contract is vendored from an API release (`contract/`), `schema.ts` is
 * generated from it; see docs/specs/admin-app.md, "API client".
 */
import "server-only";

export {
  createKnotumApiClient,
  KnotumApiError,
  RequestNotSent,
  type KnotumApiClient,
  type KnotumApiClientOptions,
  type KnotumApiFailureCause,
} from "./client.ts";
export type { components, operations, paths } from "./schema.ts";
export {
  DEFAULT_TIMEOUT_MS,
  OPERATION_TIMEOUTS_MS,
  type OperationKey,
} from "./timeouts.ts";
export {
  requestToken,
  type AccessToken,
  type ClientCredentials,
  type TokenFailure,
  type TokenGrant,
  type TokenResult,
} from "./token.ts";
