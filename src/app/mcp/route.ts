import { createMcpHandler, withMcpAuth } from "mcp-handler";

import { ApiKey } from "~/server/api-key";
import { appContext } from "~/server/context";
import { MCP_INSTRUCTIONS, registerLinkTools } from "~/server/mcp";

export const maxDuration = 60;

const mcp = createMcpHandler(
  (server) => registerLinkTools(server, appContext()),
  { instructions: MCP_INSTRUCTIONS },
  { streamableHttpEndpoint: "/mcp", disableSse: true, maxDuration: 60 },
);

/** Same API keys as the REST API: Authorization: Bearer <key>. */
const handler = withMcpAuth(
  mcp,
  async (_req, token) => {
    const key = await ApiKey.verify(appContext().db, token);
    return key ? { token: token ?? "", clientId: key.id, scopes: [] } : undefined;
  },
  { required: true },
);

export { handler as DELETE, handler as GET, handler as POST };
