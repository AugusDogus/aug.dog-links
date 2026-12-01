import "server-only";

import { env } from "~/env";
import { createDb, type Db } from "./client";

/** Reuse one client across dev HMR reloads. */
const globalForDb = globalThis as unknown as { db: Db | undefined };

export const db =
  globalForDb.db ??
  createDb({ url: env.DATABASE_URL, authToken: env.DATABASE_TOKEN });
if (env.NODE_ENV !== "production") globalForDb.db = db;

export type { Db };
