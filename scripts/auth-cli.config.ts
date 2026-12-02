/**
 * Config for the Better Auth CLI only (`bun x auth generate --config scripts/auth-cli.config.ts`).
 * Uses placeholder credentials: generation reads the plugin schema, it never signs in.
 */
import { betterAuth } from "better-auth";

import { authOptions } from "../src/server/auth-options";
import { createDb } from "../src/server/db/client";

export const auth = betterAuth(
  authOptions({
    db: createDb({ url: "file:local.db" }),
    secret: "cli-placeholder-secret-not-used-for-anything",
    baseURL: "http://localhost:3000",
    github: { clientId: "cli-placeholder", clientSecret: "cli-placeholder" },
  }),
);
