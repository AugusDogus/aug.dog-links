import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";

import type { Db } from "./db/client";
import { account, user } from "./db/schema";
import { Owner } from "./owner";
import { createTestDb } from "./test-db";

let db: Db;
let cleanup: () => void;

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb());
});
afterEach(() => cleanup());

describe("Owner.ensure", () => {
  test("creates the owner user linked to the GitHub account id", async () => {
    await Owner.ensure(db, { githubId: "9794679", name: "AugusDogus" });

    const [owner] = await db.select().from(user).where(eq(user.id, Owner.USER_ID));
    expect(owner?.name).toBe("AugusDogus");
    // A placeholder that no real GitHub account can have, so nothing can link to it by email.
    expect(owner?.emailVerified).toBe(false);

    const accounts = await db.select().from(account).where(eq(account.userId, Owner.USER_ID));
    expect(accounts.map((a) => [a.providerId, a.accountId])).toEqual([
      ["github", "9794679"],
    ]);
  });

  test("is idempotent and follows a changed GitHub id", async () => {
    await Owner.ensure(db, { githubId: "1", name: "AugusDogus" });
    await Owner.ensure(db, { githubId: "1", name: "AugusDogus" });
    await Owner.ensure(db, { githubId: "2", name: "AugusDogus" });

    const accounts = await db.select().from(account).where(eq(account.userId, Owner.USER_ID));
    expect(accounts.map((a) => a.accountId)).toEqual(["2"]);
    expect(await db.select().from(user)).toHaveLength(1);
  });
});
