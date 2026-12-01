import { redirect } from "next/navigation";

import { Owner } from "~/server/owner";
import { getSession } from "~/server/session";
import { SignInButton } from "./sign-in-button";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (session?.user.id === Owner.USER_ID) redirect("/dashboard");
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex max-w-sm flex-col gap-6 px-4 py-24">
      <h1 className="font-medium">aug.dog</h1>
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
