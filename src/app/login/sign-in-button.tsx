"use client";

import { useState } from "react";

import { authClient } from "~/lib/auth-client";

export function SignInButton() {
  const [pending, setPending] = useState(false);

  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await authClient.signIn.social({
          provider: "github",
          callbackURL: "/dashboard",
          // Better Auth appends ?error=<code>, e.g. signup_disabled.
          errorCallbackURL: "/login",
        });
      }}
      className="border-line hover:border-fg w-fit border px-3 py-2 disabled:opacity-50"
    >
      {pending ? "Redirecting..." : "Sign in with GitHub"}
    </button>
  );
}
