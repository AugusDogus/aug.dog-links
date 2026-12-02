import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { ConnectedApps } from "./connected-apps";
import type { Db } from "./db/client";
import { oauthAccessToken, oauthClient, oauthConsent, oauthRefreshToken } from "./db/schema";
import { Owner } from "./owner";
import { createTestDb } from "./test-db";

let db: Db;
let cleanup: () => void;

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb());
  await Owner.ensure(db, { githubId: "1", name: "owner" });
});
afterEach(() => cleanup());

/** Rows as Better Auth's OAuth provider writes them after a consent. */
async function connect(clientId: string, name: string | null, uri: string | null, at: Date) {
  await db.insert(oauthClient).values({ id: `id-${clientId}`, clientId, name, uri, redirectUris: ["http://x/cb"] });
  await db.insert(oauthConsent).values({
    id: `consent-${clientId}`,
    clientId,
    userId: Owner.USER_ID,
    scopes: ["openid"],
    createdAt: at,
    updatedAt: at,
  });
}

describe("ConnectedApps", () => {
  test("lists consented apps, newest first, with last use from refreshes", async () => {
    await connect("claude", "Claude", "https://claude.ai", new Date("2026-12-01T10:00:00Z"));
    await connect("cursor", null, "http://insecure.example", new Date("2026-12-02T10:00:00Z"));
    await db.insert(oauthRefreshToken).values({
      id: "r1",
      token: "t1",
      clientId: "claude",
      userId: Owner.USER_ID,
      scopes: ["openid"],
      expiresAt: new Date("2027-01-01T00:00:00Z"),
      createdAt: new Date("2026-12-03T10:00:00Z"),
    });

    const apps = await ConnectedApps.list(db, Owner.USER_ID);
    expect(apps.map((a) => [a.id, a.name, a.uri])).toEqual([
      ["consent-cursor", "Unnamed app", null],
      ["consent-claude", "Claude", "https://claude.ai"],
    ]);
    expect(apps[1]?.lastUsedAt?.toISOString()).toBe("2026-12-03T10:00:00.000Z");
    expect(apps[0]?.lastUsedAt).toBeNull();
  });

  test("disconnect revokes the consent and the app's tokens", async () => {
    await connect("claude", "Claude", null, new Date());
    await db.insert(oauthAccessToken).values({
      id: "a1",
      token: "at",
      clientId: "claude",
      userId: Owner.USER_ID,
      scopes: ["openid"],
      expiresAt: new Date(Date.now() + 3600e3),
      createdAt: new Date(),
    });
    expect(await ConnectedApps.isConnected(db, Owner.USER_ID, "claude")).toBe(true);

    expect(await ConnectedApps.disconnect(db, Owner.USER_ID, "consent-claude")).toBe(true);
    expect(await ConnectedApps.isConnected(db, Owner.USER_ID, "claude")).toBe(false);
    expect(await db.select().from(oauthAccessToken)).toHaveLength(0);
    expect(await ConnectedApps.list(db, Owner.USER_ID)).toEqual([]);
    expect(await ConnectedApps.disconnect(db, Owner.USER_ID, "consent-claude")).toBe(false);
  });
});
