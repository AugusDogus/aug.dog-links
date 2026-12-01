import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth, type Session } from "./auth";
import { Owner } from "./owner";

export const getSession = cache(async (): Promise<Session | null> =>
  auth.api.getSession({ headers: await headers() }),
);

/** For dashboard pages and server actions. */
export async function requireOwner(): Promise<Session> {
  const session = await getSession();
  if (session?.user.id !== Owner.USER_ID) redirect("/login");
  return session;
}
