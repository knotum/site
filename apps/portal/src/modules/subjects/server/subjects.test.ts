import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

import { createKnotumApiClient } from "@knotum/api-client";
import { startStub, type RunningStub } from "@knotum/api-client/stub";
import { adminAccount, stubClient } from "@knotum/api-client/stub/fixtures";
import { subjects as copy } from "@/content/subjects";

const { api, refresh, requireSession } = vi.hoisted(() => ({
  api: { url: "", token: "" },
  refresh: vi.fn(),
  requireSession: vi.fn(async () => ({
    userId: "u",
    partyId: null,
    roles: ["admin"],
  })),
}));

vi.mock("next/cache", () => ({ refresh }));
vi.mock("@/modules/auth/server", () => ({
  requireSession,
  apiFor: () =>
    createKnotumApiClient({
      baseUrl: api.url,
      fetch: async (request) => {
        request.headers.set("Authorization", `Bearer ${api.token}`);
        return fetch(request);
      },
    }),
}));

import { apiFor } from "@/modules/auth/server";

import { linkSubject, unlinkSubject } from "./actions";
import { readSubjects } from "./subjects";

const LATEIN = 3;
const MATHE = 4;
const choose = (partId: string) => {
  const form = new FormData();
  form.set("part_id", partId);
  return form;
};
const client = () => apiFor(undefined as never);
const row = async (id: number) =>
  (await readSubjects(client())).rows.find((subject) => subject.id === id);
/** The labels the lesson dialog offers. */
const billable = async () =>
  (await client().GET("/api/v1/billing/subjects")).data!.items.map(
    ({ label }) => label,
  );
const adminLines = () =>
  (["info", "warn", "error"] as const)
    .flatMap((level) => vi.mocked(console[level]).mock.calls)
    .map(([line]) => String(line))
    .filter((line) => line.startsWith("[admin]"));

let stub: RunningStub;
beforeAll(async () => {
  stub = await startStub();
  api.url = stub.url;
});
afterAll(() => stub.close());
beforeEach(async () => {
  refresh.mockClear();
  requireSession.mockClear();
  for (const level of ["info", "warn", "error"] as const) {
    vi.spyOn(console, level)
      .mockReset()
      .mockImplementation(() => {});
  }
  // A login of its own: the test starts from the fixtures, whatever another test wrote.
  const response = await fetch(`${stub.url}/api/v1/auth/token`, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "password",
      username: adminAccount.username,
      password: adminAccount.password,
      client_id: stubClient.clientId,
      client_secret: stubClient.clientSecret,
    }),
  });
  api.token = (
    (await response.json()) as { access_token: string }
  ).access_token;
});

test("a subject without a part is listed, offered for lessons once it is linked, and gone from them once unlinked", async () => {
  expect(await row(LATEIN)).toEqual({
    id: LATEIN,
    title: "Latein",
    partId: null,
    partName: null,
  });
  expect(await billable()).not.toContain("Latein");

  expect(await linkSubject(LATEIN, null, {}, choose("7006"))).toEqual({});
  expect(await row(LATEIN)).toMatchObject({
    partId: "7006",
    partName: "Nachhilfe Latein",
  });
  expect(await billable()).toContain("Latein");

  expect(await unlinkSubject(LATEIN)).toEqual({});
  expect(await row(LATEIN)).toMatchObject({ partId: null });
  expect(await billable()).not.toContain("Latein");

  expect(requireSession).toHaveBeenCalledTimes(2);
  expect(requireSession).toHaveBeenNthCalledWith(1, { role: "admin" });
  expect(requireSession).toHaveBeenNthCalledWith(2, { role: "admin" });
  expect(refresh).toHaveBeenCalledTimes(2);
  expect(adminLines()).toEqual([
    `[admin] subject_link ok {"subjectId":${LATEIN},"partId":"7006"}`,
    `[admin] subject_unlink ok {"subjectId":${LATEIN}}`,
  ]);
});

test("without sevDesk's parts the subjects still show, their links without a name", async () => {
  stub.failNextWrite("sevdesk-parts", {
    status: 502,
    code: "sevdesk_unavailable",
  });
  const view = await readSubjects(client());

  expect(view.parts).toBeNull();
  expect(view.rows).toHaveLength(6);
  expect(view.rows.find(({ id }) => id === MATHE)).toEqual({
    id: MATHE,
    title: "Mathe",
    partId: "7003",
    partName: null,
  });
  expect(adminLines()).toEqual([
    '[admin] subject_parts_read failed {"cause":"sevdesk_unavailable"}',
  ]);
});

const { byCode, unknown } = copy.errors;
test.each([
  // The visitor's page is older than the link: the newer one stays.
  {
    name: "changed meanwhile",
    seen: "7001",
    part: "7006",
    failure: undefined,
    message: byCode.subject_part_changed,
    rereads: true,
    outcome: "refused",
  },
  {
    name: "seen as unlinked",
    seen: null,
    part: "7006",
    failure: undefined,
    message: byCode.subject_part_changed,
    rereads: true,
    outcome: "refused",
  },
  {
    name: "a part sevDesk no longer lists",
    seen: "7003",
    part: "7999",
    failure: undefined,
    message: byCode.sevdesk_part_unknown,
    rereads: true,
    outcome: "refused",
  },
  {
    name: "sevDesk away: nothing was stored",
    seen: "7003",
    part: "7006",
    failure: { status: 502, code: "sevdesk_unavailable" },
    message: byCode.sevdesk_unavailable,
    rereads: false,
    outcome: "refused",
  },
  {
    name: "a server error: the outcome is open",
    seen: "7003",
    part: "7006",
    failure: { status: 503, code: "service_unavailable" },
    message: unknown,
    rereads: true,
    outcome: "failed",
  },
  {
    name: "no part chosen",
    seen: "7003",
    part: "",
    failure: undefined,
    message: byCode.validation_error,
    rereads: false,
    outcome: "invalid",
  },
])(
  "a link refused or open says so and keeps the old one: $name",
  async ({ seen, part, failure, message, rereads, outcome }) => {
    if (failure) stub.failNextWrite(String(MATHE), failure);

    expect(await linkSubject(MATHE, seen, {}, choose(part))).toEqual({
      message,
    });

    expect(await row(MATHE)).toMatchObject({ partId: "7003" });
    expect(refresh).toHaveBeenCalledTimes(rereads ? 1 : 0);
    expect(adminLines()).toEqual([
      expect.stringContaining(`[admin] subject_link ${outcome} `),
    ]);
  },
);
