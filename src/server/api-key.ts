import { desc, eq } from "drizzle-orm";
import { customAlphabet } from "nanoid";

import type { Db } from "./db/client";
import { apiKey } from "./db/schema";

export type ApiKey = Omit<typeof apiKey.$inferSelect, "hash">;

const TOKEN_PREFIX = "augdog_";
const TOKEN_SHAPE = /^augdog_[A-Za-z0-9]{32}$/;
/** 32 base62 characters is about 190 bits of entropy. */
const randomSecret = customAlphabet(
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
  32,
);

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

const publicColumns = {
  id: apiKey.id,
  name: apiKey.name,
  prefix: apiKey.prefix,
  createdAt: apiKey.createdAt,
  lastUsedAt: apiKey.lastUsedAt,
};

export const ApiKey = {
  /** Returns the token once; afterwards only its hash exists. */
  async create(db: Db, input: { name: string }): Promise<{ token: string; key: ApiKey }> {
    const name = input.name.trim();
    if (!name) throw new Error("ApiKey.create: name is required (it labels the key in the dashboard).");
    const token = TOKEN_PREFIX + randomSecret();
    const [key] = await db
      .insert(apiKey)
      .values({
        id: crypto.randomUUID(),
        name,
        prefix: token.slice(0, TOKEN_PREFIX.length + 4),
        hash: await sha256Hex(token),
      })
      .returning(publicColumns);
    if (!key) throw new Error("ApiKey.create: insert returned no row.");
    return { token, key };
  },

  async list(db: Db): Promise<ApiKey[]> {
    return db.select(publicColumns).from(apiKey).orderBy(desc(apiKey.createdAt));
  },

  async revoke(db: Db, id: string): Promise<void> {
    await db.delete(apiKey).where(eq(apiKey.id, id));
  },

  /** The key a bearer token belongs to, or undefined. Updates lastUsedAt. */
  async verify(db: Db, token: string | undefined): Promise<ApiKey | undefined> {
    if (!token || !TOKEN_SHAPE.test(token)) return undefined;
    const [key] = await db
      .update(apiKey)
      .set({ lastUsedAt: new Date() })
      .where(eq(apiKey.hash, await sha256Hex(token)))
      .returning(publicColumns);
    return key;
  },
} as const;
