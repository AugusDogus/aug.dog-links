/**
 * Creates (or updates) the single owner account linked to a GitHub user id.
 * Run once per database: `OWNER_GITHUB_ID=123 bun run owner:ensure`.
 * Find your id with `gh api user --jq .id`.
 */
import { createDb } from "../src/server/db/client";
import { Owner } from "../src/server/owner";

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const url = process.env.DATABASE_URL;
const githubId = process.env.OWNER_GITHUB_ID;
const name = process.env.OWNER_NAME ?? "owner";

if (!url) fail("DATABASE_URL is not set. Use the same database the app uses (see .env.example).");
if (!githubId || !/^\d+$/.test(githubId)) {
  fail(
    `OWNER_GITHUB_ID must be your numeric GitHub user id (got ${JSON.stringify(githubId)}). Find it with: gh api user --jq .id`,
  );
}

const db = createDb({ url, authToken: process.env.DATABASE_TOKEN });
await Owner.ensure(db, { githubId, name });
console.log(`Owner linked to GitHub user ${githubId} in ${new URL(url).host || url}.`);
