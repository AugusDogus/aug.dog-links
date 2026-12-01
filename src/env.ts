import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

const emailList = z
  .string()
  .transform((value) =>
    value
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter((email) => email.length > 0),
  )
  .pipe(z.array(z.email()).min(1, "ALLOWED_EMAILS needs at least one email"));

export const env = createEnv({
  server: {
    DATABASE_URL: z.string().min(1),
    DATABASE_TOKEN: z.string().optional(),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    GITHUB_CLIENT_ID: z.string().min(1),
    GITHUB_CLIENT_SECRET: z.string().min(1),
    ALLOWED_EMAILS: emailList,
    ROOT_REDIRECT_URL: z.url().default("https://augie.gg"),
    VERCEL: z.literal("1").optional(),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
  },
  client: {},
  experimental__runtimeEnv: {},
  skipValidation: process.env.SKIP_ENV_VALIDATION === "true",
  emptyStringAsUndefined: true,
});
