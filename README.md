# aug.dog

A small, single-owner link shortener with click analytics. Runs on Vercel with
Turso (libSQL) and Better Auth.

- `aug.dog/<key>` redirects (302) and records the click after responding.
- `aug.dog/dashboard` creates, copies and deletes links, with per-link stats:
  clicks per day, unique visitors, referrers, countries, cities, devices,
  browsers and operating systems.
- Bots, link unfurlers and `HEAD` requests are not counted. Raw IPs are never
  stored; a SHA-256 of IP + user agent only distinguishes unique visitors.
- The short link's query string is forwarded to the destination
  (`aug.dog/x?utm_source=y`).

## Setup

```sh
bun install
cp .env.example .env    # fill in the values
bun run db:migrate
OWNER_GITHUB_ID=$(gh api user --jq .id) OWNER_NAME=you bun run owner:ensure
bun run dev
```

Sign-in uses a GitHub OAuth app whose callback URL is
`<BETTER_AUTH_URL>/api/auth/callback/github`. Sign-up is disabled: only the
GitHub account linked by `owner:ensure` can sign in, matched by GitHub user id.

## Checks

```sh
bun test && bun run check && bun run build
```

## License

AGPL-3.0. Bot detection and query passthrough are adapted from
[Dub](https://github.com/dubinc/dub) (AGPL-3.0).
