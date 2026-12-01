import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { ApiKey } from "./api-key";
import type { Db } from "./db/client";
import type { LinkOpsContext } from "./link-ops";
import { RestApi } from "./rest";
import { createTestDb } from "./test-db";

let ctx: LinkOpsContext;
let db: Db;
let token: string;
let cleanup: () => void;

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb());
  ctx = { db, shortOrigin: "https://aug.dog" };
  ({ token } = await ApiKey.create(db, { name: "test" }));
});
afterEach(() => cleanup());

function req(path: string, init: { method?: string; body?: unknown; auth?: string | null } = {}) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const auth = init.auth === undefined ? `Bearer ${token}` : init.auth;
  if (auth) headers.authorization = auth;
  return new Request(`https://aug.dog${path}`, {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
}

describe("RestApi", () => {
  test("rejects requests without a valid API key", async () => {
    for (const auth of [null, "Bearer nope", "Basic abc"]) {
      const res = await RestApi.listLinks(ctx, req("/api/v1/links", { auth }));
      expect(res.status).toBe(401);
      expect(res.headers.get("www-authenticate")).toContain("Bearer");
      expect((await res.json()).error.code).toBe("unauthorized");
    }
  });

  test("creates, lists, gets and deletes a link", async () => {
    const created = await RestApi.createLink(
      ctx,
      req("/api/v1/links", { method: "POST", body: { url: "https://a.com", key: "gh" } }),
    );
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ link: { key: "gh", shortUrl: "https://aug.dog/gh" } });

    const listed = await (await RestApi.listLinks(ctx, req("/api/v1/links"))).json();
    expect(listed.links.map((l: { key: string }) => l.key)).toEqual(["gh"]);

    const got = await RestApi.getLink(ctx, req("/api/v1/links/gh"), "gh");
    expect((await got.json()).link.url).toBe("https://a.com/");

    const deleted = await RestApi.deleteLink(ctx, req("/api/v1/links/gh", { method: "DELETE" }), "gh");
    expect(deleted.status).toBe(200);
    expect((await RestApi.getLink(ctx, req("/api/v1/links/gh"), "gh")).status).toBe(404);
  });

  test("maps errors to status codes", async () => {
    const post = (body: unknown) => RestApi.createLink(ctx, req("/api/v1/links", { method: "POST", body }));
    await post({ url: "https://a.com", key: "gh" });
    expect((await post({ url: "https://b.com", key: "gh" })).status).toBe(409);
    expect((await post({ url: "javascript:x" })).status).toBe(400);
    const missing = await post({ key: "x" });
    expect(missing.status).toBe(400);
    expect((await missing.json()).error.message).toContain("url");

    const badJson = await RestApi.createLink(
      ctx,
      new Request("https://aug.dog/api/v1/links", {
        method: "POST",
        headers: { authorization: `Bearer ${token}` },
        body: "{not json",
      }),
    );
    expect(badJson.status).toBe(400);
  });

  test("returns stats with a validated days window", async () => {
    await RestApi.createLink(ctx, req("/api/v1/links", { method: "POST", body: { url: "https://a.com", key: "gh" } }));
    const ok = await RestApi.linkStats(ctx, req("/api/v1/links/gh/stats?days=7"), "gh");
    expect(ok.status).toBe(200);
    const body = await ok.json();
    expect(body.days).toBe(7);
    expect(body.byDay).toHaveLength(7);
    expect((await RestApi.linkStats(ctx, req("/api/v1/links/gh/stats?days=abc"), "gh")).status).toBe(400);
    expect((await RestApi.linkStats(ctx, req("/api/v1/links/nope/stats"), "nope")).status).toBe(404);
  });
});
