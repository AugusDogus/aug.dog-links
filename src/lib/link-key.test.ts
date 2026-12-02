import { describe, expect, test } from "bun:test";

import { LinkKey } from "./link-key";

describe("LinkKey.parse", () => {
  test("accepts letters, digits, dashes and underscores", () => {
    const result = LinkKey.parse("Git_hub-2");
    expect(result.isOk()).toBe(true);
    expect(result.unwrap()).toBe("Git_hub-2");
  });

  test("trims surrounding whitespace", () => {
    expect(LinkKey.parse("  gh ").unwrap()).toBe(
      "gh",
    );
  });

  test("rejects an empty key", () => {
    const result = LinkKey.parse("   ");
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.reason).toBe("empty");
  });

  test("rejects slashes, dots and spaces", () => {
    for (const key of ["a/b", "a.b", "a b", "ünï"]) {
      const result = LinkKey.parse(key);
      expect(result.isErr()).toBe(true);
      if (result.isErr()) expect(result.error.reason).toBe("invalid-characters");
    }
  });

  test("rejects keys longer than 64 characters", () => {
    const result = LinkKey.parse("a".repeat(65));
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.reason).toBe("too-long");
  });

  test("rejects keys reserved for app routes, case-insensitively", () => {
    for (const key of ["dashboard", "API", "login", "mcp", "consent"]) {
      const result = LinkKey.parse(key);
      expect(result.isErr()).toBe(true);
      if (result.isErr()) expect(result.error.reason).toBe("reserved");
    }
  });
});

describe("LinkKey.random", () => {
  test("produces valid 7-character keys", () => {
    for (let i = 0; i < 50; i++) {
      const key = LinkKey.random();
      expect(key).toHaveLength(7);
      expect(LinkKey.parse(key).isOk()).toBe(true);
    }
  });
});
