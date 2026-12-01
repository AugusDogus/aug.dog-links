import type { Result } from "better-result";
import { z } from "zod";

import { ApiKey } from "./api-key";
import { LinkOps, type LinkOpError, type LinkOpsContext } from "./link-ops";

/**
 * REST transport over LinkOps. Every handler authenticates with
 * `Authorization: Bearer <api key>` and answers JSON; errors are
 * `{ error: { code, message } }`.
 */

type ErrorCode = LinkOpError["code"] | "unauthorized";

const STATUS: Record<ErrorCode, number> = {
  invalid_input: 400,
  unauthorized: 401,
  not_found: 404,
  conflict: 409,
};

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
}

function error(code: ErrorCode, message: string): Response {
  const headers: Record<string, string> =
    code === "unauthorized" ? { "www-authenticate": 'Bearer realm="aug.dog"' } : {};
  return json({ error: { code, message } }, STATUS[code], headers);
}

function respond<T>(result: Result<T, LinkOpError>, status = 200): Response {
  return result.isOk() ? json(result.value, status) : error(result.error.code, result.error.message);
}

async function authorized(ctx: LinkOpsContext, req: Request): Promise<boolean> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : undefined;
  return (await ApiKey.verify(ctx.db, token)) !== undefined;
}

const UNAUTHORIZED_MESSAGE =
  "Missing or invalid API key. Send Authorization: Bearer <key>; create keys at /dashboard/keys.";

/** Wraps a handler with API key auth. */
function withAuth<A extends unknown[]>(
  handler: (ctx: LinkOpsContext, req: Request, ...args: A) => Promise<Response>,
) {
  return async (ctx: LinkOpsContext, req: Request, ...args: A): Promise<Response> =>
    (await authorized(ctx, req)) ? handler(ctx, req, ...args) : error("unauthorized", UNAUTHORIZED_MESSAGE);
}

const CreateBody = z.object({
  url: z.string({ error: "url is required: the destination to redirect to." }),
  key: z.string().optional(),
});

function formatIssues(issues: z.core.$ZodIssue[]): string {
  return issues.map((issue) => issue.message).join(" ");
}

export const RestApi = {
  listLinks: withAuth(async (ctx) => json({ links: await LinkOps.list(ctx) })),

  createLink: withAuth(async (ctx, req) => {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return error("invalid_input", 'Body must be JSON, e.g. {"url": "https://example.com", "key": "optional"}.');
    }
    const parsed = CreateBody.safeParse(body);
    if (!parsed.success) return error("invalid_input", formatIssues(parsed.error.issues));
    const created = await LinkOps.create(ctx, parsed.data);
    return created.isOk() ? json({ link: created.value }, 201) : respond(created);
  }),

  getLink: withAuth(async (ctx, _req, key: string) => {
    const link = await LinkOps.get(ctx, key);
    return link.isOk() ? json({ link: link.value }) : respond(link);
  }),

  deleteLink: withAuth(async (ctx, _req, key: string) => respond(await LinkOps.remove(ctx, key))),

  linkStats: withAuth(async (ctx, req, key: string) => {
    const raw = new URL(req.url).searchParams.get("days");
    const days = raw === null ? undefined : Number(raw);
    if (days !== undefined && Number.isNaN(days)) {
      return error("invalid_input", `days must be a whole number from 1 to 365 (got "${raw}").`);
    }
    return respond(await LinkOps.stats(ctx, key, { days }));
  }),
} as const;
