import { McpServer, type CallToolResult } from "@modelcontextprotocol/server";
import type { Result } from "better-result";
import { z } from "zod";

import { LinkOps, type LinkOpError, type LinkOpsContext } from "./link-ops";

/** MCP tools over LinkOps: one per dashboard action. */

export const MCP_INSTRUCTIONS =
  "Manage aug.dog short links. A link maps aug.dog/<key> to a destination URL and records clicks. " +
  "Use list_links to see keys, create_link to shorten a URL (omit key for a random one), " +
  "get_link_stats for clicks, referrers, countries, cities, devices, browsers and operating systems.";

function ok(value: Record<string, unknown>, summary: string): CallToolResult {
  return {
    content: [{ type: "text", text: `${summary}\n\n${JSON.stringify(value, null, 2)}` }],
    structuredContent: value,
  };
}

function fail(error: LinkOpError): CallToolResult {
  return { isError: true, content: [{ type: "text", text: `${error.code}: ${error.message}` }] };
}

function toResult<T extends Record<string, unknown>>(
  result: Result<T, LinkOpError>,
  summary: (value: T) => string,
): CallToolResult {
  return result.isOk() ? ok(result.value, summary(result.value)) : fail(result.error);
}

const keyArg = z.string().describe('The short key, e.g. "gh" for aug.dog/gh.');

/** A fresh MCP server with the link tools, one per request. */
export function createLinkServer(ctx: LinkOpsContext): McpServer {
  const server = new McpServer({ name: "aug.dog", version: "1.0.0" }, { instructions: MCP_INSTRUCTIONS });

  server.registerTool(
    "list_links",
    {
      title: "List links",
      description: "List every short link, newest first, with its destination and total clicks.",
      annotations: { readOnlyHint: true },
    },
    async () => {
      const links = await LinkOps.list(ctx);
      return ok({ links }, `${links.length} ${links.length === 1 ? "link" : "links"}.`);
    },
  );

  server.registerTool(
    "create_link",
    {
      title: "Create link",
      description:
        "Shorten a URL. Omit key to get a random 7-character one. Keys may use letters, numbers, dashes and underscores.",
      inputSchema: z.object({
        url: z.string().describe("Destination URL. A missing scheme gets https://."),
        key: z.string().optional().describe("Custom short key. Omit for a random one."),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
    },
    async ({ url, key }) =>
      toResult(
        (await LinkOps.create(ctx, { url, key })).map((link) => ({ link })),
        ({ link }) => `Created ${link.shortUrl} -> ${link.url}`,
      ),
  );

  server.registerTool(
    "get_link",
    {
      title: "Get link",
      description: "Get one link by key: destination, short URL, creation time and total clicks.",
      inputSchema: z.object({ key: keyArg }),
      annotations: { readOnlyHint: true },
    },
    async ({ key }) =>
      toResult(
        (await LinkOps.get(ctx, key)).map((link) => ({ link })),
        ({ link }) => `${link.shortUrl} -> ${link.url} (${link.clicks} clicks)`,
      ),
  );

  server.registerTool(
    "delete_link",
    {
      title: "Delete link",
      description: "Delete a link and all of its click history. This can't be undone.",
      inputSchema: z.object({ key: keyArg }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
    },
    async ({ key }) => toResult(await LinkOps.remove(ctx, key), ({ deleted }) => `Deleted aug.dog/${deleted}.`),
  );

  server.registerTool(
    "get_link_stats",
    {
      title: "Get link stats",
      description:
        "Click analytics for one link over the last N UTC days: total clicks, unique visitors, clicks per day, " +
        "and top referrers, countries, cities, devices, browsers and operating systems. Bots aren't counted.",
      inputSchema: z.object({
        key: keyArg,
        days: z.number().int().min(1).max(365).optional().describe("Window in days, 1 to 365. Defaults to 30."),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ key, days }) =>
      toResult(
        await LinkOps.stats(ctx, key, { days }),
        (stats) =>
          `${stats.link.shortUrl}: ${stats.total} clicks, ${stats.uniqueVisitors} unique visitors in the last ${stats.days} days.`,
      ),
  );

  return server;
}
