import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import type { ClickData } from "~/lib/click-event";
import type { Db } from "./db/client";
import { Click } from "./click";
import { Link } from "./link";
import { createTestDb } from "./test-db";

const SHORT_HOST = "aug.dog";

let db: Db;
let cleanup: () => void;

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb());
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

describe("Link.create", () => {
  test("stores a link with the given key and normalized URL", async () => {
    const result = await Link.create(db, {
      key: "gh",
      url: "github.com/AugusDogus",
      shortHost: SHORT_HOST,
    });
    expect(result.isOk()).toBe(true);
    const found = await Link.findByKey(db, "gh");
    expect(found?.url).toBe("https://github.com/AugusDogus");
  });

  test("generates a key when none is given", async () => {
    const link = (
      await Link.create(db, { key: "", url: "https://x.com", shortHost: SHORT_HOST })
    ).unwrap();
    expect(link.key).toHaveLength(7);
  });

  test("refuses a key that's already taken without touching the existing link", async () => {
    await Link.create(db, { key: "gh", url: "https://a.com", shortHost: SHORT_HOST });
    const result = await Link.create(db, {
      key: "gh",
      url: "https://b.com",
      shortHost: SHORT_HOST,
    });
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error._tag).toBe("LinkKeyTakenError");
    expect((await Link.findByKey(db, "gh"))?.url).toBe("https://a.com/");
  });

  test("passes through validation errors", async () => {
    const result = await Link.create(db, {
      key: "dashboard",
      url: "https://a.com",
      shortHost: SHORT_HOST,
    });
    expect(result.isErr() && result.error._tag).toBe("InvalidLinkKeyError");
  });
});

describe("Link.remove", () => {
  test("deletes the link and its clicks", async () => {
    const link = (
      await Link.create(db, { key: "gh", url: "https://a.com", shortHost: SHORT_HOST })
    ).unwrap();
    await Click.record(db, link.id, visit);
    await Link.remove(db, link.id);
    expect(await Link.findByKey(db, "gh")).toBeUndefined();
    expect((await Click.statsFor(db, link.id, { days: 30 })).total).toBe(0);
  });
});

describe("Link.listWithCounts", () => {
  test("lists newest links first with their click totals", async () => {
    const a = (
      await Link.create(db, { key: "a", url: "https://a.com", shortHost: SHORT_HOST })
    ).unwrap();
    await Link.create(db, { key: "b", url: "https://b.com", shortHost: SHORT_HOST });
    await Click.record(db, a.id, visit);
    await Click.record(db, a.id, visit);

    const rows = await Link.listWithCounts(db);
    expect(rows.map((row) => [row.key, row.clicks])).toEqual([
      ["b", 0],
      ["a", 2],
    ]);
  });
});

describe("Click.statsFor", () => {
  test("aggregates totals, unique visitors and breakdowns", async () => {
    const link = (
      await Link.create(db, { key: "gh", url: "https://a.com", shortHost: SHORT_HOST })
    ).unwrap();
    await Click.record(db, link.id, visit);
    await Click.record(db, link.id, visit);
    await Click.record(db, link.id, {
      ...visit,
      identityHash: "b".repeat(64),
      referer: "https://twitter.com/x",
      refererDomain: "twitter.com",
      country: "DE",
      city: "Berlin",
      device: "Mobile",
    });

    const stats = await Click.statsFor(db, link.id, { days: 30 });
    expect(stats.total).toBe(3);
    expect(stats.uniqueVisitors).toBe(2);
    expect(stats.referers).toEqual([
      { label: "(direct)", clicks: 2 },
      { label: "twitter.com", clicks: 1 },
    ]);
    expect(stats.countries[0]).toEqual({ label: "US", clicks: 2 });
    expect(stats.devices).toEqual([
      { label: "Desktop", clicks: 2 },
      { label: "Mobile", clicks: 1 },
    ]);
    expect(stats.byDay).toHaveLength(30);
    expect(stats.byDay.at(-1)?.clicks).toBe(3);
  });

  test("excludes clicks older than the window", async () => {
    const link = (
      await Link.create(db, { key: "gh", url: "https://a.com", shortHost: SHORT_HOST })
    ).unwrap();
    const old = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000);
    await Click.record(db, link.id, visit, old);
    await Click.record(db, link.id, visit);
    expect((await Click.statsFor(db, link.id, { days: 30 })).total).toBe(1);
  });
});
