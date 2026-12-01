import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import type { ClickData } from "~/lib/click-event";
import { Click } from "./click";
import type { Db } from "./db/client";
import { LinkOps, type LinkOpsContext } from "./link-ops";
import { createTestDb } from "./test-db";

let ctx: LinkOpsContext;
let db: Db;
let cleanup: () => void;

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb());
  ctx = { db, shortOrigin: "https://aug.dog" };
});
afterEach(() => cleanup());

const visit: ClickData = {
  identityHash: "a".repeat(64),
  referer: null,
  refererDomain: "(direct)",
  country: "US",
  region: "IL",
  city: "Chicago",
  device: "Desktop",
  browser: "Chrome",
  os: "Mac OS",
};

describe("LinkOps", () => {
  test("create returns the link with its short URL", async () => {
    const link = (await LinkOps.create(ctx, { url: "github.com/AugusDogus", key: "gh" })).unwrap();
    expect(link).toMatchObject({
      key: "gh",
      url: "https://github.com/AugusDogus",
      shortUrl: "https://aug.dog/gh",
      clicks: 0,
    });
    expect(new Date(link.createdAt).toString()).not.toBe("Invalid Date");
  });

  test("create maps validation and conflicts to error codes", async () => {
    await LinkOps.create(ctx, { url: "https://a.com", key: "gh" });
    const taken = await LinkOps.create(ctx, { url: "https://b.com", key: "gh" });
    const badUrl = await LinkOps.create(ctx, { url: "javascript:alert(1)" });
    const badKey = await LinkOps.create(ctx, { url: "https://a.com", key: "a/b" });
    expect(taken.isErr() && taken.error.code).toBe("conflict");
    expect(badUrl.isErr() && badUrl.error.code).toBe("invalid_input");
    expect(badKey.isErr() && badKey.error.code).toBe("invalid_input");
    if (taken.isErr()) expect(taken.error.message).toContain("aug.dog/gh already exists");
  });

  test("create without a key generates one", async () => {
    const link = (await LinkOps.create(ctx, { url: "https://a.com" })).unwrap();
    expect(link.key).toHaveLength(7);
  });

  test("list and get include click totals", async () => {
    const created = (await LinkOps.create(ctx, { url: "https://a.com", key: "gh" })).unwrap();
    const [row] = await LinkOps.list(ctx);
    expect(row?.key).toBe("gh");
    const linkId = (await db.query.link.findFirst())?.id ?? "";
    await Click.record(db, linkId, visit);
    expect((await LinkOps.list(ctx))[0]?.clicks).toBe(1);
    expect((await LinkOps.get(ctx, "gh")).unwrap()).toMatchObject({ ...created, clicks: 1 });
  });

  test("get, remove and stats report not_found for unknown keys", async () => {
    for (const result of [
      await LinkOps.get(ctx, "nope"),
      await LinkOps.remove(ctx, "nope"),
      await LinkOps.stats(ctx, "nope", {}),
    ]) {
      expect(result.isErr() && result.error.code).toBe("not_found");
    }
  });

  test("remove deletes the link", async () => {
    await LinkOps.create(ctx, { url: "https://a.com", key: "gh" });
    expect((await LinkOps.remove(ctx, "gh")).unwrap()).toEqual({ deleted: "gh" });
    expect((await LinkOps.get(ctx, "gh")).isErr()).toBe(true);
  });

  test("stats returns the breakdowns and validates the window", async () => {
    await LinkOps.create(ctx, { url: "https://a.com", key: "gh" });
    const linkId = (await db.query.link.findFirst())?.id ?? "";
    await Click.record(db, linkId, visit);

    const stats = (await LinkOps.stats(ctx, "gh", { days: 7 })).unwrap();
    expect(stats.link.key).toBe("gh");
    expect(stats.days).toBe(7);
    expect(stats.total).toBe(1);
    expect(stats.byDay).toHaveLength(7);
    expect(stats.countries).toEqual([{ label: "US", clicks: 1 }]);

    expect((await LinkOps.stats(ctx, "gh", {})).unwrap().days).toBe(30);
    for (const days of [0, 366, 1.5]) {
      const result = await LinkOps.stats(ctx, "gh", { days });
      expect(result.isErr() && result.error.code).toBe("invalid_input");
    }
  });
});
