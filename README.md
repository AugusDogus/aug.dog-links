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

## API and MCP

Everything the dashboard does is also available to agents and scripts. All
three call the same operations (`src/server/link-ops.ts`), so validation and
errors match. Create API keys at `/dashboard/keys` and send them as
`Authorization: Bearer <key>`.

| Action      | REST (`/api/v1`)                  | MCP tool         |
| ----------- | --------------------------------- | ---------------- |
| List links  | `GET /links`                      | `list_links`     |
| Create link | `POST /links` `{url, key?}`       | `create_link`    |
| Get link    | `GET /links/{key}`                | `get_link`       |
| Delete link | `DELETE /links/{key}`             | `delete_link`    |
| Link stats  | `GET /links/{key}/stats?days=30`  | `get_link_stats` |

- OpenAPI: `/api/v1/openapi.json`. Errors are
  `{ "error": { "code", "message" } }` with codes `invalid_input` (400),
  `unauthorized` (401), `not_found` (404) and `conflict` (409).
- MCP (streamable HTTP): `/mcp`, authorized two ways:
  - **OAuth** via [`@better-auth/mcp`](https://www.better-auth.com/docs/plugins/mcp).
    Clients discover it from the 401 challenge
    (`/.well-known/oauth-protected-resource/mcp`), register with a Client ID
    Metadata Document (or dynamic registration as a fallback), send you
    through GitHub sign-in, and ask for approval on `/consent`:
    `claude mcp add --transport http aug-dog https://aug.dog/mcp`
  - **API key** for headless agents:
    `claude mcp add --transport http aug-dog https://aug.dog/mcp --header "Authorization: Bearer <key>"`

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
