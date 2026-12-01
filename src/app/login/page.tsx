import { redirect } from "next/navigation";

import { isAllowedEmail } from "~/server/auth";
import { getSession } from "~/server/session";
import { SignInButton } from "./sign-in-button";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (session && isAllowedEmail(session.user.email)) redirect("/dashboard");
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex max-w-sm flex-col gap-6 px-4 py-24">
      <h1 className="font-medium">aug.dog</h1>
      {(error || session) && (
        <p className="text-accent">
          {session
            ? `${session.user.email} isn't allowed to manage links here. Sign in with the owner's GitHub account.`
            : "Sign-in didn't complete. This GitHub account may not be allowed here; try the owner's account."}
        </p>
      )}
      <SignInButton />
    </main>
  );
}
