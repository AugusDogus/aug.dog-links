import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import { env } from "~/env";
import { db } from "./db";

/**
 * Single-owner sign-in. Nobody can sign up; the owner's GitHub account is
 * linked ahead of time by `bun run owner:ensure` (see src/server/owner.ts),
 * and Better Auth matches sign-ins by GitHub account id.
 */
export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, { provider: "sqlite" }),
  emailAndPassword: { enabled: false },
  socialProviders: {
    github: {
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
      disableSignUp: true,
    },
  },
  account: { accountLinking: { enabled: false } },
  advanced: { trustedProxyHeaders: true },
});

export type Session = typeof auth.$Infer.Session;
