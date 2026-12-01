import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import type { Db } from "./db/client";
import { registerLinkTools } from "./mcp";
import { createTestDb } from "./test-db";

let db: Db;
let client: Client;
let cleanup: () => void;

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb());
  const server = new McpServer({ name: "aug.dog", version: "test" });
  registerLinkTools(server, { db, shortOrigin: "https://aug.dog" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  client = new Client({ name: "test", version: "test" });
  await client.connect(clientTransport);
});
afterEach(async () => {
  await client.close();
  cleanup();
});

async function call(name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args });
  return {
    isError: result.isError === true,
    data: z.record(z.string(), z.unknown()).optional().parse(result.structuredContent),
    text: Array.isArray(result.content) ? result.content.map((c) => ("text" in c ? c.text : "")).join("") : "",
  };
}

describe("MCP link tools", () => {
  test("exposes one tool per dashboard action, with read-only hints on reads", async () => {
    const { tools } = await client.listTools();
    const byName = Object.fromEntries(tools.map((t) => [t.name, t]));
    expect(Object.keys(byName).sort()).toEqual([
      "create_link",
      "delete_link",
      "get_link",
      "get_link_stats",
      "list_links",
    ]);
    expect(byName.list_links?.annotations?.readOnlyHint).toBe(true);
    expect(byName.get_link_stats?.annotations?.readOnlyHint).toBe(true);
    expect(byName.delete_link?.annotations?.destructiveHint).toBe(true);
  });

  test("create, list, get, stats and delete round-trip", async () => {
    const created = await call("create_link", { url: "github.com/AugusDogus", key: "gh" });
    expect(created.isError).toBe(false);
    expect(created.data?.link).toMatchObject({ key: "gh", shortUrl: "https://aug.dog/gh" });
    expect(created.text).toContain("https://aug.dog/gh");

    const listed = await call("list_links");
    expect(listed.data?.links).toEqual([expect.objectContaining({ key: "gh" })]);

    expect((await call("get_link", { key: "gh" })).data?.link).toMatchObject({ clicks: 0 });

    const stats = await call("get_link_stats", { key: "gh", days: 7 });
    expect(stats.data).toMatchObject({ days: 7, total: 0 });

    expect((await call("delete_link", { key: "gh" })).data).toEqual({ deleted: "gh" });
    expect((await call("list_links")).data?.links).toEqual([]);
  });

  test("returns tool errors with actionable messages", async () => {
    await call("create_link", { url: "https://a.com", key: "gh" });
    const taken = await call("create_link", { url: "https://b.com", key: "gh" });
    expect(taken.isError).toBe(true);
    expect(taken.text).toContain("conflict");
    expect(taken.text).toContain("already exists");

    const missing = await call("get_link", { key: "nope" });
    expect(missing.isError).toBe(true);
    expect(missing.text).toContain("not_found");
  });
});
