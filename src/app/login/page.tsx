import { redirect } from "next/navigation";

import { Owner } from "~/server/owner";
import { getSession } from "~/server/session";
import { SignInButton } from "./sign-in-button";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; client_id?: string }>;
}) {
  const { error, client_id } = await searchParams;
  // During an MCP client's OAuth flow the signed query must stay on this page,
  // so the auth client can resume authorization after sign-in.
  const authorizingClient = typeof client_id === "string";
  const session = await getSession();
  if (session?.user.id === Owner.USER_ID && !authorizingClient) redirect("/dashboard");

  return (
    <main className="mx-auto flex max-w-sm flex-col gap-6 px-4 py-24">
      <h1 className="font-medium">aug.dog</h1>
      {authorizingClient && <p className="text-muted">Sign in to connect an app to your aug.dog links.</p>}
      {error && (
        <p className="text-accent">
          {error === "signup_disabled"
            ? "That GitHub account isn't the owner of this site. Sign in with the owner's account."
            : `Sign-in didn't complete (${error}). Try again; if it keeps failing, check the server logs.`}
        </p>
      )}
      <SignInButton />
    </main>
  );
}
