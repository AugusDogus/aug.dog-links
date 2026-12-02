import "server-only";

import { betterAuth } from "better-auth";

import { env } from "~/env";
import { authOptions } from "./auth-options";
import { db } from "./db";

export const auth = betterAuth(
  authOptions({
    db,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    github: { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET },
  }),
);

export type Session = typeof auth.$Infer.Session;
