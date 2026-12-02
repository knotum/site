import assert from "node:assert/strict";
import { test } from "vitest";

import { EnvError, parseServerEnv } from "@/lib/env";

const knotumApi = {
  KNOTUM_API_URL: "http://localhost:8000",
  KNOTUM_API_CLIENT_ID: "portal",
  KNOTUM_API_CLIENT_SECRET: "sf_live_synthetic",
};

test("variables the portal does not read never reach its environment", () => {
  assert.deepEqual(
    parseServerEnv({ CAL_API_KEY: "cal_live_test123", PATH: "/bin" }),
    {},
  );
});

test("without the knotum API variables the portal runs unconfigured", () => {
  assert.deepEqual(parseServerEnv({}), {});
  assert.deepEqual(
    parseServerEnv({
      KNOTUM_API_URL: "",
      KNOTUM_API_CLIENT_ID: "",
      KNOTUM_API_CLIENT_SECRET: "",
    }),
    {},
  );
});

test("all three knotum API variables configure the connection", () => {
  assert.deepEqual(parseServerEnv(knotumApi), knotumApi);
});

test("part of the knotum API variables stops the server, naming the missing ones", () => {
  assert.throws(
    () =>
      parseServerEnv({
        KNOTUM_API_URL: knotumApi.KNOTUM_API_URL,
        KNOTUM_API_CLIENT_ID: knotumApi.KNOTUM_API_CLIENT_ID,
      }),
    (error) =>
      error instanceof EnvError &&
      error.message.startsWith("KNOTUM_API_CLIENT_SECRET missing"),
  );
});

test.each([
  ["KNOTUM_API_URL", "ftp://knotum-api.test"],
  ["KNOTUM_API_URL", "http://localhost:8000/api/v1"],
  ["KNOTUM_API_CLIENT_ID", "por tal"],
  ["KNOTUM_API_CLIENT_SECRET", "sf_live_synthetic\n"],
])(
  "a malformed %s stops the server without echoing the value",
  (name, value) => {
    assert.throws(
      () => parseServerEnv({ ...knotumApi, [name]: value }),
      (error) =>
        error instanceof EnvError &&
        error.message.startsWith(`${name} is set but malformed`) &&
        !error.message.includes(value.trim()),
    );
  },
);
