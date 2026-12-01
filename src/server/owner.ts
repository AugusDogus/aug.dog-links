import type { Db } from "./db/client";
import { account, user } from "./db/schema";

const USER_ID = "owner";
const ACCOUNT_ID = "owner-github";
/** `.invalid` is reserved (RFC 2606), so no GitHub account can claim it. */
const PLACEHOLDER_EMAIL = "owner@aug.dog.invalid";

/**
 * The single person allowed to sign in. GitHub sign-up is disabled, so the
 * owner's user row and GitHub account link are created here ahead of time;
 * Better Auth then matches sign-ins by GitHub account id, never by email.
 */
export const Owner = {
  USER_ID,

  async ensure(db: Db, input: { githubId: string; name: string }): Promise<void> {
    await db.batch([
      db
        .insert(user)
        .values({
          id: USER_ID,
          name: input.name,
          email: PLACEHOLDER_EMAIL,
          emailVerified: false,
        })
        .onConflictDoNothing({ target: user.id }),
      db
        .insert(account)
        .values({
          id: ACCOUNT_ID,
          accountId: input.githubId,
          providerId: "github",
          userId: USER_ID,
        })
        // A fixed row id keeps exactly one link, even if the GitHub id changes.
        .onConflictDoUpdate({
          target: account.id,
          set: { accountId: input.githubId, updatedAt: new Date() },
        }),
    ]);
  },
} as const;
