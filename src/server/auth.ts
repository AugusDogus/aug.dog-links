import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";

import { env } from "~/env";
import { db } from "./db";

export function isAllowedEmail(email: string): boolean {
  return env.ALLOWED_EMAILS.includes(email.toLowerCase());
}

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, { provider: "sqlite" }),
  emailAndPassword: { enabled: false },
  socialProviders: {
    github: {
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
    },
  },
  advanced: { trustedProxyHeaders: true },
  databaseHooks: {
    user: {
      create: {
        // This is a single-owner app: only allowlisted GitHub emails get an account.
        before: async (user) => {
          if (!isAllowedEmail(user.email)) {
            throw new APIError("FORBIDDEN", {
              message:
                "This GitHub account isn't allowed to manage aug.dog links. Sign in with the owner's account.",
            });
          }
        },
      },
    },
  },
});

export type Session = typeof auth.$Infer.Session;
