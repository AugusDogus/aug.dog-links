import { Result, TaggedError } from "better-result";

import { Click, type ClickStats } from "./click";
import type { Db } from "./db/client";
import { Link, type LinkWithCount } from "./link";

/**
 * Every link operation, shared by the dashboard, the REST API and the MCP
 * server so all three behave identically. Inputs are validated here; errors
 * carry a stable `code` each transport maps to its own status.
 */
export type LinkOpsContext = { db: Db; shortOrigin: string };

/** A link as every transport returns it. */
export type LinkView = {
  key: string;
  url: string;
  shortUrl: string;
  createdAt: string;
  clicks: number;
};

export type LinkStatsView = ClickStats & { link: LinkView; days: number };

export type LinkOpErrorCode = "invalid_input" | "not_found" | "conflict";

export class LinkOpError extends TaggedError("LinkOpError")<{
  code: LinkOpErrorCode;
  message: string;
}>() {}

const DEFAULT_DAYS = 30;
const MAX_DAYS = 365;

function view(ctx: LinkOpsContext, link: LinkWithCount): LinkView {
  return {
    key: link.key,
    url: link.url,
    shortUrl: `${ctx.shortOrigin}/${link.key}`,
    createdAt: link.createdAt.toISOString(),
    clicks: link.clicks,
  };
}

function notFound(key: string): LinkOpError {
  return new LinkOpError({
    code: "not_found",
    message: `No link with key "${key}". List links to see which keys exist.`,
  });
}

export const LinkOps = {
  async list(ctx: LinkOpsContext): Promise<LinkView[]> {
    return (await Link.listWithCounts(ctx.db)).map((link) => view(ctx, link));
  },

  /** Omit `key` (or pass "") to get a random one. */
  async create(
    ctx: LinkOpsContext,
    input: { url: string; key?: string },
  ): Promise<Result<LinkView, LinkOpError>> {
    const created = await Link.create(ctx.db, {
      url: input.url,
      key: input.key ?? "",
      shortHost: new URL(ctx.shortOrigin).host,
    });
    if (created.isErr()) {
      const code = created.error._tag === "LinkKeyTakenError" ? "conflict" : "invalid_input";
      return Result.err(new LinkOpError({ code, message: created.error.message }));
    }
    return Result.ok(view(ctx, { ...created.value, clicks: 0 }));
  },

  async get(ctx: LinkOpsContext, key: string): Promise<Result<LinkView, LinkOpError>> {
    const link = await Link.findByKeyWithCount(ctx.db, key);
    return link ? Result.ok(view(ctx, link)) : Result.err(notFound(key));
  },

  async remove(
    ctx: LinkOpsContext,
    key: string,
  ): Promise<Result<{ deleted: string }, LinkOpError>> {
    const link = await Link.findByKey(ctx.db, key);
    if (!link) return Result.err(notFound(key));
    await Link.remove(ctx.db, link.id);
    return Result.ok({ deleted: key });
  },

  /** Clicks over the last `days` UTC days (default 30, at most 365). */
  async stats(
    ctx: LinkOpsContext,
    key: string,
    input: { days?: number },
  ): Promise<Result<LinkStatsView, LinkOpError>> {
    const days = input.days ?? DEFAULT_DAYS;
    if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) {
      return Result.err(
        new LinkOpError({
          code: "invalid_input",
          message: `days must be a whole number from 1 to ${MAX_DAYS} (got ${days}).`,
        }),
      );
    }
    const link = await Link.findByKeyWithCount(ctx.db, key);
    if (!link) return Result.err(notFound(key));
    const stats = await Click.statsFor(ctx.db, link.id, { days });
    return Result.ok({ ...stats, link: view(ctx, link), days });
  },
} as const;
