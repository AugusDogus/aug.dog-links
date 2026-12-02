import { oauthProviderAuthServerMetadata } from "@better-auth/oauth-provider";

import { auth } from "~/server/auth";

/**
 * RFC 8414 authorization server metadata, at the root and at the issuer-path
 * form (/.well-known/oauth-authorization-server/api/auth), since Better Auth
 * lives under /api/auth.
 */
export const GET = oauthProviderAuthServerMetadata(auth);
