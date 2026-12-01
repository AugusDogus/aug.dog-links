import { Result, TaggedError } from "better-result";

/** An absolute http(s) URL a short link redirects to. */
export type TargetUrl = string;

export type InvalidTargetUrlReason =
  | "malformed"
  | "unsupported-scheme"
  | "self-referential";

export class InvalidTargetUrlError extends TaggedError("InvalidTargetUrlError")<{
  input: string;
  reason: InvalidTargetUrlReason;
  message: string;
}>() {
  constructor(args: { input: string; reason: InvalidTargetUrlReason }) {
    super({ ...args, message: messageFor(args.reason) });
  }
}

function messageFor(reason: InvalidTargetUrlReason): string {
  switch (reason) {
    case "malformed":
      return "That doesn't look like a web address. Paste a full URL, e.g. https://example.com.";
    case "unsupported-scheme":
      return "Only http:// and https:// links can be shortened.";
    case "self-referential":
      return "A short link can't point at another short link on this domain, since that would loop.";
  }
}

const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

function stripWww(host: string): string {
  return host.toLowerCase().replace(/^www\./, "");
}

export const TargetUrl = {
  /**
   * Validates user input. Bare hosts like "example.com/x" get https://.
   * `shortHost` is the short-link domain, which targets may not point back to.
   */
  parse(
    input: string,
    shortHost: string,
  ): Result<TargetUrl, InvalidTargetUrlError> {
    const trimmed = input.trim();
    const candidate = HAS_SCHEME.test(trimmed) ? trimmed : `https://${trimmed}`;

    let url: URL;
    try {
      url = new URL(candidate);
    } catch {
      return Result.err(new InvalidTargetUrlError({ input, reason: "malformed" }));
    }

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return Result.err(
        new InvalidTargetUrlError({ input, reason: "unsupported-scheme" }),
      );
    }
    if (!url.hostname.includes(".") && url.hostname !== "localhost") {
      return Result.err(new InvalidTargetUrlError({ input, reason: "malformed" }));
    }
    if (stripWww(url.hostname) === stripWww(shortHost)) {
      return Result.err(
        new InvalidTargetUrlError({ input, reason: "self-referential" }),
      );
    }
    return Result.ok(url.toString());
  },

  /**
   * Forwards the short link's query string to the target, overriding
   * duplicate keys (aug.dog/x?utm_source=a -> target?utm_source=a).
   * Adapted from Dub's getFinalUrl (AGPL-3.0, github.com/dubinc/dub).
   */
  withPassthroughQuery(target: TargetUrl, query: URLSearchParams): string {
    if (query.size === 0) return target;
    const url = new URL(target);
    for (const [key, value] of query) url.searchParams.set(key, value);
    return url.toString();
  },
} as const;
