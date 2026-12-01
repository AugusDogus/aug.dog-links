import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth, isAllowedEmail, type Session } from "./auth";

export const getSession = cache(async (): Promise<Session | null> =>
  auth.api.getSession({ headers: await headers() }),
);

/**
 * For dashboard pages and server actions. Re-checks the allowlist so removing
 * an email from ALLOWED_EMAILS revokes access without deleting the account.
 */
export async function requireOwner(): Promise<Session> {
  const session = await getSession();
  if (!session || !isAllowedEmail(session.user.email)) redirect("/login");
  return session;
}
