import type { Config } from "drizzle-kit";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `drizzle-kit needs ${name}. Set it in .env (see .env.example), e.g. DATABASE_URL=file:local.db for local work.`,
    );
  }
  return value;
}

export default {
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: {
    url: requiredEnv("DATABASE_URL"),
    authToken: process.env.DATABASE_TOKEN,
  },
} satisfies Config;
