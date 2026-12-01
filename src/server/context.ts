import "server-only";

import { env } from "~/env";
import { db } from "./db";
import type { LinkOpsContext } from "./link-ops";

/** The production LinkOps context: the app database and the public short-link origin. */
export function appContext(): LinkOpsContext {
  return { db, shortOrigin: new URL(env.BETTER_AUTH_URL).origin };
}
