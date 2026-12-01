import { describe, expect, test } from "bun:test";

import { TargetUrl } from "./target-url";

const SHORT_HOST = "aug.dog";

describe("TargetUrl.parse", () => {
  test("accepts http and https URLs and normalizes them", () => {
    expect(
      TargetUrl.parse("https://github.com/AugusDogus", SHORT_HOST).unwrap(),
    ).toBe("https://github.com/AugusDogus");
    expect(TargetUrl.parse("http://example.com", SHORT_HOST).unwrap()).toBe(
      "http://example.com/",
    );
  });

  test("adds https:// when the scheme is missing", () => {
    expect(TargetUrl.parse("augie.gg/blog", SHORT_HOST).unwrap()).toBe(
      "https://augie.gg/blog",
    );
  });

  test("rejects non-web schemes", () => {
    for (const input of ["javascript:alert(1)", "ftp://x.com", "data:text/html,hi"]) {
      const result = TargetUrl.parse(input, SHORT_HOST);
      expect(result.isErr()).toBe(true);
      if (result.isErr()) expect(result.error.reason).toBe("unsupported-scheme");
    }
  });

  test("rejects garbage", () => {
    const result = TargetUrl.parse("not a url", SHORT_HOST);
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.reason).toBe("malformed");
  });

  test("rejects links back to the short domain to prevent redirect loops", () => {
    for (const input of ["https://aug.dog/x", "https://WWW.aug.dog/"]) {
      const result = TargetUrl.parse(input, SHORT_HOST);
      expect(result.isErr()).toBe(true);
      if (result.isErr()) expect(result.error.reason).toBe("self-referential");
    }
  });
});

describe("TargetUrl.withPassthroughQuery", () => {
  const target = "https://example.com/page?a=1&b=2";

  test("returns the target unchanged when there is no query", () => {
    expect(TargetUrl.withPassthroughQuery(target, new URLSearchParams())).toBe(
      "https://example.com/page?a=1&b=2",
    );
  });

  test("adds and overrides params from the short link's query", () => {
    const params = new URLSearchParams("b=9&utm_source=twitter");
    expect(TargetUrl.withPassthroughQuery(target, params)).toBe(
      "https://example.com/page?a=1&b=9&utm_source=twitter",
    );
  });
});
