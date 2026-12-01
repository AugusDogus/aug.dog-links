import { Result, TaggedError } from "better-result";
import { count, desc, eq } from "drizzle-orm";

import { LinkKey, type InvalidLinkKeyError } from "~/lib/link-key";
import { TargetUrl, type InvalidTargetUrlError } from "~/lib/target-url";
import type { Db } from "./db/client";
import { click, link } from "./db/schema";

export type Link = typeof link.$inferSelect;
export type LinkWithCount = Link & { clicks: number };

export class LinkKeyTakenError extends TaggedError("LinkKeyTakenError")<{
  key: string;
  message: string;
}>() {
  constructor(args: { key: string }) {
    super({
      ...args,
      message: `aug.dog/${args.key} already exists. Pick a different key, or delete the existing link first.`,
    });
  }
}

export type CreateLinkError =
  | InvalidLinkKeyError
  | InvalidTargetUrlError
  | LinkKeyTakenError;

/** Random keys collide rarely; retry a few times before giving up. */
const RANDOM_KEY_ATTEMPTS = 5;

async function insert(db: Db, key: string, url: string): Promise<Link | undefined> {
  const [row] = await db
    .insert(link)
    .values({ id: crypto.randomUUID(), key, url })
    .onConflictDoNothing({ target: link.key })
    .returning();
  return row;
}

function withCounts(db: Db) {
  return db
    .select({
      id: link.id,
      key: link.key,
      url: link.url,
      createdAt: link.createdAt,
      clicks: count(click.id),
    })
    .from(link)
    .leftJoin(click, eq(click.linkId, link.id))
    .groupBy(link.id)
    .$dynamic();
}

export const Link = {
  /** A blank key gets a random one. */
  async create(
    db: Db,
    input: { key: string; url: string; shortHost: string },
  ): Promise<Result<Link, CreateLinkError>> {
    const url = TargetUrl.parse(input.url, input.shortHost);
    if (url.isErr()) return Result.err(url.error);

    if (input.key.trim() === "") {
      for (let attempt = 0; attempt < RANDOM_KEY_ATTEMPTS; attempt++) {
        const row = await insert(db, LinkKey.random(), url.value);
        if (row) return Result.ok(row);
      }
      throw new Error(
        `Link.create: ${RANDOM_KEY_ATTEMPTS} random keys in a row were already taken. This shouldn't happen at this table size; check the link table for runaway inserts.`,
      );
    }

    const key = LinkKey.parse(input.key);
    if (key.isErr()) return Result.err(key.error);
    const row = await insert(db, key.value, url.value);
    return row
      ? Result.ok(row)
      : Result.err(new LinkKeyTakenError({ key: key.value }));
  },

  async findByKey(db: Db, key: string): Promise<Link | undefined> {
    const [row] = await db.select().from(link).where(eq(link.key, key)).limit(1);
    return row;
  },

  async listWithCounts(db: Db): Promise<LinkWithCount[]> {
    return withCounts(db).orderBy(desc(link.createdAt), desc(link.key));
  },

  async findByKeyWithCount(db: Db, key: string): Promise<LinkWithCount | undefined> {
    const [row] = await withCounts(db).where(eq(link.key, key));
    return row;
  },

  /** Deletes clicks explicitly so it doesn't depend on SQLite's foreign_keys pragma. */
  async remove(db: Db, id: string): Promise<void> {
    await db.batch([
      db.delete(click).where(eq(click.linkId, id)),
      db.delete(link).where(eq(link.id, id)),
    ]);
  },
} as const;
