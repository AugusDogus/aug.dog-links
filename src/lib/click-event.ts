import { ipAddress } from "@vercel/functions";
import { userAgent } from "next/server";

import { REFERRER_BOTS, UA_BOTS } from "./bots-list";

/** What we store about one human click. Raw IPs are never kept. */
export type ClickData = {
  identityHash: string;
  referer: string | null;
  refererDomain: string;
  country: string;
  region: string;
  city: string;
  device: string;
  browser: string;
  os: string;
};

export type ClickEvent = { kind: "bot" } | { kind: "human"; data: ClickData };

const UNKNOWN = "Unknown";
const DIRECT = "(direct)";

const UA_BOT_PATTERNS = UA_BOTS.map((bot) => new RegExp(bot, "i"));
const REFERRER_BOT_PATTERNS = REFERRER_BOTS.map((bot) => new RegExp(bot, "i"));
/** Instagram's Pixel webview contains "Google/google", which isn't a crawler. */
const UA_FALSE_POSITIVES = [/Google\/google\b/g];

/** Adapted from Dub's detectBot (AGPL-3.0, github.com/dubinc/dub). */
function isBot(req: Request, ua: ReturnType<typeof userAgent>): boolean {
  if (req.method === "HEAD") return true;
  if (new URL(req.url).searchParams.has("bot")) return true;

  const sanitizedUa = UA_FALSE_POSITIVES.reduce(
    (s, pattern) => s.replace(pattern, ""),
    ua.ua,
  );
  if (ua.isBot && sanitizedUa === ua.ua) return true;
  if (UA_BOT_PATTERNS.some((pattern) => pattern.test(sanitizedUa))) return true;

  const referer = req.headers.get("referer");
  return (
    referer !== null &&
    REFERRER_BOT_PATTERNS.some((pattern) => pattern.test(referer))
  );
}

function refererDomain(referer: string | null): string {
  if (!referer) return DIRECT;
  try {
    return new URL(referer).hostname.replace(/^www\./, "") || DIRECT;
  } catch {
    return UNKNOWN;
  }
}

function header(req: Request, name: string): string {
  const value = req.headers.get(name);
  if (!value) return UNKNOWN;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(input),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export const ClickEvent = {
  /**
   * Classifies a redirect request and extracts analytics fields.
   * Vercel's geo headers are only trusted when `onVercel` is true; elsewhere a
   * client could set them itself.
   */
  async fromRequest(
    req: Request,
    { onVercel }: { onVercel: boolean },
  ): Promise<ClickEvent> {
    const ua = userAgent(req);
    if (isBot(req, ua)) return { kind: "bot" };

    const referer = req.headers.get("referer");
    const ip = (onVercel ? ipAddress(req) : undefined) ?? "local";

    return {
      kind: "human",
      data: {
        identityHash: await sha256Hex(`${ip}-${ua.ua}`),
        referer,
        refererDomain: refererDomain(referer),
        country: onVercel ? header(req, "x-vercel-ip-country") : UNKNOWN,
        region: onVercel ? header(req, "x-vercel-ip-country-region") : UNKNOWN,
        city: onVercel ? header(req, "x-vercel-ip-city") : UNKNOWN,
        device: ua.device.type ? capitalize(ua.device.type) : "Desktop",
        browser: ua.browser.name ?? UNKNOWN,
        os: ua.os.name ?? UNKNOWN,
      },
    };
  },
} as const;
