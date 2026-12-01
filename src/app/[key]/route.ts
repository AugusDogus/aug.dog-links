import { after, type NextRequest } from "next/server";

import { env } from "~/env";
import { ClickEvent } from "~/lib/click-event";
import { TargetUrl } from "~/lib/target-url";
import { Click } from "~/server/click";
import { db } from "~/server/db";
import { Link } from "~/server/link";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string }> },
): Promise<Response> {
  const { key } = await params;
  const link = await Link.findByKey(db, decodeURIComponent(key));

  if (!link) {
    return new Response(`No short link at /${key}.`, {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  // Record after the response is sent so analytics never slows the redirect.
  after(async () => {
    try {
      const event = await ClickEvent.fromRequest(req, {
        onVercel: env.VERCEL === "1",
      });
      if (event.kind === "human") await Click.record(db, link.id, event.data);
    } catch (error) {
      // The visitor was already redirected; log enough to find the gap later.
      console.error(
        `[click] Failed to record click for /${link.key} (link ${link.id}). The redirect succeeded; only this click is missing from analytics.`,
        error,
      );
    }
  });

  return new Response(null, {
    // 302, not 301: browsers cache 301s and would skip counting repeat visits.
    status: 302,
    headers: {
      location: TargetUrl.withPassthroughQuery(link.url, req.nextUrl.searchParams),
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
    },
  });
}
