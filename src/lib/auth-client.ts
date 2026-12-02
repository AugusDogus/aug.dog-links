import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { createAuthClient } from "better-auth/react";

/**
 * oauthProviderClient carries a pending MCP authorization's signed query from
 * the login and consent pages into sign-in and consent requests, so the
 * OAuth flow resumes after GitHub sign-in.
 */
export const authClient = createAuthClient({ plugins: [oauthProviderClient()] });
