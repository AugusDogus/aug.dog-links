"use client";

import { useState } from "react";

import { authClient } from "~/lib/auth-client";

export function ConsentButtons() {
  const [state, setState] = useState<{ status: "idle" | "pending" } | { status: "error"; message: string }>({
    status: "idle",
  });

  async function answer(accept: boolean) {
    setState({ status: "pending" });
    const { data, error } = await authClient.oauth2.consent({ accept });
    if (error || !data) {
      setState({
        status: "error",
        message: `Couldn't record your answer (${error?.message ?? "no response"}). Start the connection again from the app.`,
      });
      return;
    }
    window.location.href = data.url;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3">
        <button
          type="button"
          disabled={state.status === "pending"}
          onClick={() => answer(true)}
          className="bg-fg text-bg px-4 py-2 disabled:opacity-50"
        >
          Allow
        </button>
        <button
          type="button"
          disabled={state.status === "pending"}
          onClick={() => answer(false)}
          className="border-line hover:border-fg border px-4 py-2 disabled:opacity-50"
        >
          Deny
        </button>
      </div>
      {state.status === "error" && <p className="text-accent">{state.message}</p>}
    </div>
  );
}
