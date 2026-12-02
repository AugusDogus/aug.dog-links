import { requireMcpAuth } from "@better-auth/mcp";
import { createMcpHandler } from "@modelcontextprotocol/server";

import { env } from "~/env";
import { ApiKey } from "~/server/api-key";
import { auth } from "~/server/auth";
import { mcpResource } from "~/server/auth-options";
import { appContext } from "~/server/context";
import { createLinkServer } from "~/server/mcp";
import { Owner } from "~/server/owner";

export const maxDuration = 60;

const mcp = createMcpHandler(() => createLinkServer(appContext()));

/** OAuth (@better-auth/mcp): interactive clients sign in and get approved on /consent. */
const withOAuth = requireMcpAuth(
  auth,
  (req, claims) =>
    // Only the owner can sign in today; refuse anything else defensively.
    claims.sub === Owner.USER_ID
      ? mcp.fetch(req)
      : Response.json({ error: "forbidden", error_description: "Token isn't for the site owner." }, { status: 403 }),
  { resource: mcpResource(env.BETTER_AUTH_URL) },
);

const API_KEY_PREFIX = "augdog_";

/**
 * Two ways in: an OAuth access token from @better-auth/mcp, or an API key from
 * /dashboard/keys (for headless agents and scripts that can't do a browser sign-in).
 */
async function handler(req: Request): Promise<Response> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
  if (token.startsWith(API_KEY_PREFIX)) {
    return (await ApiKey.verify(appContext().db, token))
      ? mcp.fetch(req)
      : Response.json(
          { error: "invalid_token", error_description: "Unknown or revoked API key. Create one at /dashboard/keys." },
          { status: 401 },
        );
  }
  return withOAuth(req);
}

export { handler as DELETE, handler as GET, handler as POST };
