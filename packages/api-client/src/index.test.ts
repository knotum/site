import { expect, test } from "vitest";

import { createKnotumApiClient } from "./index";

test("a call goes to the knotum API's origin through the fetch the caller passes in", async () => {
  const requests: Request[] = [];
  const client = createKnotumApiClient({
    baseUrl: "http://knotum-api.test",
    fetch: async (request) => {
      requests.push(request);
      return Response.json({
        client_id: "portal",
        party_id: null,
        principal_type: "user",
        roles: ["admin"],
        scopes: [],
        user_id: "00000000-0000-4000-8000-000000000001",
      });
    },
  });

  const { data } = await client.GET("/api/v1/auth/me");

  expect(requests.map((request) => request.url)).toEqual([
    "http://knotum-api.test/api/v1/auth/me",
  ]);
  expect(data?.roles).toEqual(["admin"]);
});
