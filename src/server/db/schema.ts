import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export * from "./auth-schema";

const now = sql`(cast(unixepoch('subsecond') * 1000 as integer))`;

export const link = sqliteTable("link", {
  id: text("id").primaryKey(),
  /** The path segment after the domain: aug.dog/<key>. Unique, case-sensitive. */
  key: text("key").notNull().unique(),
  url: text("url").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(now)
    .notNull(),
});

/** Bearer tokens for the REST API and MCP server. Only a SHA-256 hash is stored. */
export const apiKey = sqliteTable("api_key", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  /** First characters of the token, shown so keys can be told apart. */
  prefix: text("prefix").notNull(),
  hash: text("hash").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(now)
    .notNull(),
  lastUsedAt: integer("last_used_at", { mode: "timestamp_ms" }),
});

/**
 * One row per non-bot redirect. Raw IPs are never stored; `identityHash`
 * (SHA-256 of IP + user agent) only distinguishes unique visitors.
 */
export const click = sqliteTable(
  "click",
  {
    id: text("id").primaryKey(),
    linkId: text("link_id")
      .notNull()
      .references(() => link.id, { onDelete: "cascade" }),
    timestamp: integer("timestamp", { mode: "timestamp_ms" })
      .default(now)
      .notNull(),
    identityHash: text("identity_hash").notNull(),
    referer: text("referer"),
    refererDomain: text("referer_domain").notNull(),
    country: text("country").notNull(),
    region: text("region").notNull(),
    city: text("city").notNull(),
    device: text("device").notNull(),
    browser: text("browser").notNull(),
    os: text("os").notNull(),
  },
  (table) => [index("click_link_time_idx").on(table.linkId, table.timestamp)],
);
