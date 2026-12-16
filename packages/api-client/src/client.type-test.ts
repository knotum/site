/**
 * Type tests, checked by `tsc --noEmit` (`pnpm typecheck`), never run: each
 * `@ts-expect-error` fails the typecheck once its line type-checks, so a
 * client that stops rejecting a wrong path, method or body turns it red.
 */
import type { KnotumApiClient } from "./client.ts";

export async function typeTests(api: KnotumApiClient): Promise<void> {
  // The right path, method and body type-check.
  await api.POST("/api/v1/auth/revoke", { body: { refresh_token: "rt" } });
  const { data } = await api.GET("/api/v1/auth/me");
  const roles: readonly string[] | undefined = data?.roles;
  void roles;

  // A path the contract does not have.
  // @ts-expect-error -- no such path
  await api.GET("/api/v1/auth/whoami");

  // A method the path does not have.
  // @ts-expect-error -- /auth/me is GET only
  await api.POST("/api/v1/auth/me");

  // A body without its required field.
  // @ts-expect-error -- refresh_token is required
  await api.POST("/api/v1/auth/revoke", { body: {} });

  // A body field of the wrong type.
  // @ts-expect-error -- refresh_token is a string
  await api.POST("/api/v1/auth/revoke", { body: { refresh_token: 42 } });

  // A response field the contract does not have.
  // @ts-expect-error -- MeResponse has no `email`
  if (data) void data.email;
}
