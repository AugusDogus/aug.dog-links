import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { ApiKey } from "./api-key";
import type { Db } from "./db/client";
import { createTestDb } from "./test-db";

let db: Db;
let cleanup: () => void;

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb());
});
afterEach(() => cleanup());

describe("ApiKey", () => {
  test("creates a key that verifies, and only stores its hash", async () => {
    const { token, key } = await ApiKey.create(db, { name: "claude" });
    expect(token).toMatch(/^augdog_[A-Za-z0-9]{32}$/);
    expect(key.name).toBe("claude");
    expect(key.prefix).toBe(token.slice(0, 11));
    expect(JSON.stringify(await ApiKey.list(db))).not.toContain(token);

    const verified = await ApiKey.verify(db, token);
    expect(verified?.id).toBe(key.id);
  });

  test("rejects unknown, malformed and missing tokens", async () => {
    await ApiKey.create(db, { name: "a" });
    expect(await ApiKey.verify(db, "augdog_" + "x".repeat(32))).toBeUndefined();
    expect(await ApiKey.verify(db, "nope")).toBeUndefined();
    expect(await ApiKey.verify(db, undefined)).toBeUndefined();
  });

  test("records when a key was last used", async () => {
    const { token, key } = await ApiKey.create(db, { name: "a" });
    expect(key.lastUsedAt).toBeNull();
    await ApiKey.verify(db, token);
    const [listed] = await ApiKey.list(db);
    expect(listed?.lastUsedAt).toBeInstanceOf(Date);
  });

  test("revoked keys stop working", async () => {
    const { token, key } = await ApiKey.create(db, { name: "a" });
    await ApiKey.revoke(db, key.id);
    expect(await ApiKey.verify(db, token)).toBeUndefined();
    expect(await ApiKey.list(db)).toHaveLength(0);
  });

  test("requires a name", async () => {
    const result = await ApiKey.create(db, { name: "  " }).catch((e: Error) => e);
    expect(result).toBeInstanceOf(Error);
  });
});
