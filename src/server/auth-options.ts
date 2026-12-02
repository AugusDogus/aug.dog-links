import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { mcp } from "@better-auth/mcp";
import type { BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { jwt } from "better-auth/plugins";

import type { Db } from "./db/client";

/**
 * Better Auth options, shared by the app (src/server/auth.ts) and the
 * Better Auth CLI (scripts/auth-cli.config.ts) so schema generation sees
 * exactly the plugins production runs.
 *
 * Single owner: GitHub sign-up is off and the owner's GitHub account is linked
 * ahead of time by `bun run owner:ensure`. MCP clients get OAuth tokens through
 * `@better-auth/mcp`, approved by the owner on /consent.
 */
export function authOptions(input: {
  db: Db;
  secret: string;
  baseURL: string;
  github: { clientId: string; clientSecret: string };
}) {
  return {
    secret: input.secret,
    baseURL: input.baseURL,
    database: drizzleAdapter(input.db, { provider: "sqlite" }),
    emailAndPassword: { enabled: false },
    socialProviders: {
      github: { ...input.github, disableSignUp: true },
    },
    account: { accountLinking: { enabled: false } },
    advanced: { trustedProxyHeaders: true },
    // The JWT plugin's own token route isn't needed; MCP uses /oauth2/token.
    disabledPaths: ["/token"],
    plugins: [
      jwt({ disableSettingJwtHeader: true }),
      mcp({
        loginPage: "/login",
        consentPage: "/consent",
        resource: mcpResource(input.baseURL),
        // Fallback for MCP clients without Client ID Metadata Document support.
        // Registration alone grants nothing: the owner still signs in and consents.
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        clientRegistrationDefaultApplicationType: "infer",
      }),
      cimd({ fetchClientMetadataResource, metadataProfile: "mcp-2026-07-28" }),
    ],
  } satisfies BetterAuthOptions;
}

/** The MCP server's protected resource identifier; tokens are audience-bound to it. */
export function mcpResource(baseURL: string): string {
  return `${new URL(baseURL).origin}/mcp`;
}
