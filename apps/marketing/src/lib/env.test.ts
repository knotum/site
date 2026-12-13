import assert from "node:assert/strict";
import { afterEach, test, vi } from "vitest";

import { EnvError, parseServerEnv } from "@/lib/env";

afterEach(() => {
  vi.unstubAllEnvs();
});

test("without a Cal.com key the booking stays unconfigured", () => {
  assert.deepEqual(parseServerEnv({}), {});
  assert.deepEqual(parseServerEnv({ CAL_API_KEY: undefined }), {});
  assert.deepEqual(parseServerEnv({ CAL_API_KEY: "" }), {});
});

test("a key of the Cal.com shape is kept", () => {
  assert.deepEqual(parseServerEnv({ CAL_API_KEY: "cal_live_test123" }), {
    CAL_API_KEY: "cal_live_test123",
  });
});

test.each([
  ["1", "drops the Cal.com key", "cal_live_test123", {}, 1],
  ["1", "drops a malformed key without stopping", "sk_wrong", {}, 1],
  ["1", "has no key to drop", "", {}, 0],
  [
    "0",
    "keeps the key",
    "cal_live_test123",
    { CAL_API_KEY: "cal_live_test123" },
    0,
  ],
])(
  "with CLAUDECODE=%s the server %s, and a log line never shows the key",
  (claudecode, _behaviour, key, expected, lines) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    assert.deepEqual(
      parseServerEnv({ CLAUDECODE: claudecode, CAL_API_KEY: key }),
      expected,
    );

    assert.equal(warn.mock.calls.length, lines);
    for (const [line] of warn.mock.calls) {
      assert.match(
        String(line),
        /^\[env\] CAL_API_KEY is ignored in an agent session/,
      );
      assert.ok(!String(line).includes(key));
    }
  },
);

test("a malformed key stops the server with a message that never shows the key", () => {
  for (const key of ["  ", "cal_live_test 123", "sk_wrong", "cal_test_123"]) {
    assert.throws(
      () => parseServerEnv({ CAL_API_KEY: key }),
      (error: unknown) => {
        assert.ok(error instanceof EnvError);
        assert.match(error.message, /^CAL_API_KEY is set but malformed: /);
        assert.match(error.message, /cal_live_/);
        assert.ok(!error.message.includes(key));
        return true;
      },
    );
  }
});

test("the environment is parsed once", async () => {
  vi.resetModules();
  vi.stubEnv("CAL_API_KEY", "cal_live_test123");
  const { serverEnv } = await import("@/lib/env");
  const first = serverEnv();
  vi.stubEnv("CAL_API_KEY", "");
  assert.equal(serverEnv(), first);
  assert.equal(serverEnv().CAL_API_KEY, "cal_live_test123");
});
