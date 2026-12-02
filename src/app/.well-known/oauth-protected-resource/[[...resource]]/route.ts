import { auth } from "~/server/auth";

/**
 * RFC 9728 protected resource metadata. MCP clients fetch
 * /.well-known/oauth-protected-resource/mcp (named in the 401 challenge from
 * /mcp); the @better-auth/mcp plugin answers it from inside the auth handler.
 */
export const GET = (req: Request) => auth.handler(req);
export const HEAD = GET;
