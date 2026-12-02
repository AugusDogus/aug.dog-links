import { Result, TaggedError } from "better-result";
import { customAlphabet } from "nanoid";

/** The path segment of a short link: aug.dog/<key>. */
export type LinkKey = string;

const MAX_LENGTH = 64;
const VALID = /^[A-Za-z0-9_-]+$/;

/** First path segments owned by the app itself; a link can't shadow them. */
const RESERVED = new Set(["api", "consent", "dashboard", "login", "mcp", "_next"]);

/** No look-alike characters (0/O, 1/l/I) so keys are easy to read aloud. */
const randomKey = customAlphabet(
  "23456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ",
  7,
);

export type InvalidLinkKeyReason =
  | "empty"
  | "too-long"
  | "invalid-characters"
  | "reserved";

export class InvalidLinkKeyError extends TaggedError("InvalidLinkKeyError")<{
  key: string;
  reason: InvalidLinkKeyReason;
  message: string;
}> {
  constructor(args: { key: string; reason: InvalidLinkKeyReason }) {
    super({ ...args, message: messageFor(args.key, args.reason) });
  }
}

function messageFor(key: string, reason: InvalidLinkKeyReason): string {
  switch (reason) {
    case "empty":
      return "Enter a short key, or leave it blank to generate one.";
    case "too-long":
      return `"${key.slice(0, 20)}..." is too long. Keys can be at most ${MAX_LENGTH} characters.`;
    case "invalid-characters":
      return `"${key}" has characters that can't be used. Use only letters, numbers, dashes and underscores.`;
    case "reserved":
      return `"${key}" is used by the app itself. Pick a different key.`;
  }
}

export const LinkKey = {
  parse(input: string): Result<LinkKey, InvalidLinkKeyError> {
    const key = input.trim();
    if (key.length === 0) {
      return Result.err(new InvalidLinkKeyError({ key, reason: "empty" }));
    }
    if (key.length > MAX_LENGTH) {
      return Result.err(new InvalidLinkKeyError({ key, reason: "too-long" }));
    }
    if (!VALID.test(key)) {
      return Result.err(
        new InvalidLinkKeyError({ key, reason: "invalid-characters" }),
      );
    }
    if (RESERVED.has(key.toLowerCase())) {
      return Result.err(new InvalidLinkKeyError({ key, reason: "reserved" }));
    }
    return Result.ok(key);
  },

  random(): LinkKey {
    return randomKey();
  },
} as const;
