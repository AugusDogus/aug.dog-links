import { env } from "~/env";

/** The bare domain sends visitors to the main site. */
export function GET(): Response {
  return Response.redirect(env.ROOT_REDIRECT_URL, 302);
}
