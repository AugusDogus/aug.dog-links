import { env } from "~/env";
import { openApiDocument } from "~/server/openapi";

export function GET(): Response {
  return Response.json(openApiDocument(new URL(env.BETTER_AUTH_URL).origin));
}
