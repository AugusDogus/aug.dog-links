import { describe, expect, test } from "bun:test";

import { ClickEvent } from "./click-event";

const CHROME_MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const SAFARI_IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

function request(
  headers: Record<string, string>,
  init: { method?: string; url?: string } = {},
): Request {
  return new Request(init.url ?? "https://aug.dog/gh", {
    method: init.method ?? "GET",
    headers,
  });
}

describe("ClickEvent.fromRequest", () => {
  test("captures referrer, geo and device for a human visitor on Vercel", async () => {
    const event = await ClickEvent.fromRequest(
      request({
        "user-agent": SAFARI_IPHONE,
        referer: "https://www.twitter.com/augusdogus/status/1",
        "x-real-ip": "203.0.113.9",
        "x-vercel-ip-country": "US",
        "x-vercel-ip-country-region": "IL",
        "x-vercel-ip-city": "Chicago",
      }),
      { onVercel: true },
    );

    expect(event.kind).toBe("human");
    if (event.kind !== "human") return;
    expect(event.data).toMatchObject({
      referer: "https://www.twitter.com/augusdogus/status/1",
      refererDomain: "twitter.com",
      country: "US",
      region: "IL",
      city: "Chicago",
      device: "Mobile",
      browser: "Mobile Safari",
      os: "iOS",
    });
    expect(event.data.identityHash).toMatch(/^[0-9a-f]{64}$/);
  });

  test("decodes percent-encoded city names from Vercel", async () => {
    const event = await ClickEvent.fromRequest(
      request({ "user-agent": CHROME_MAC, "x-vercel-ip-city": "S%C3%A3o%20Paulo" }),
      { onVercel: true },
    );
    expect(event.kind === "human" && event.data.city).toBe("São Paulo");
  });

  test("labels direct visits and missing geo explicitly", async () => {
    const event = await ClickEvent.fromRequest(
      request({ "user-agent": CHROME_MAC }),
      { onVercel: false },
    );
    expect(event.kind).toBe("human");
    if (event.kind !== "human") return;
    expect(event.data).toMatchObject({
      referer: null,
      refererDomain: "(direct)",
      country: "Unknown",
      city: "Unknown",
      device: "Desktop",
      browser: "Chrome",
      os: "Mac OS",
    });
  });

  test("ignores geo headers when not running on Vercel, since they could be spoofed", async () => {
    const event = await ClickEvent.fromRequest(
      request({ "user-agent": CHROME_MAC, "x-vercel-ip-country": "FR" }),
      { onVercel: false },
    );
    expect(event.kind === "human" && event.data.country).toBe("Unknown");
  });

  test("gives the same visitor the same identity hash", async () => {
    const make = () =>
      ClickEvent.fromRequest(
        request({ "user-agent": CHROME_MAC, "x-real-ip": "198.51.100.1" }),
        { onVercel: true },
      );
    const [a, b] = await Promise.all([make(), make()]);
    expect(a.kind === "human" && b.kind === "human").toBe(true);
    if (a.kind === "human" && b.kind === "human") {
      expect(a.data.identityHash).toBe(b.data.identityHash);
    }
  });

  test("treats crawlers, link unfurlers, curl and HEAD requests as bots", async () => {
    const bots = [
      request({ "user-agent": "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)" }),
      request({ "user-agent": "facebookexternalhit/1.1" }),
      request({ "user-agent": "curl/8.10.1" }),
      request({ "user-agent": CHROME_MAC }, { method: "HEAD" }),
      request({ "user-agent": CHROME_MAC }, { url: "https://aug.dog/gh?bot=1" }),
    ];
    for (const req of bots) {
      const event = await ClickEvent.fromRequest(req, { onVercel: true });
      expect(event.kind).toBe("bot");
    }
  });
});
