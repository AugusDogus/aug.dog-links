"use client";

import { useActionState } from "react";

import { createApiKeyAction, type CreateKeyState } from "../actions";
import { CopyButton } from "../copy-button";

const initial: CreateKeyState = { status: "idle" };

export function CreateKeyForm() {
  const [state, action, pending] = useActionState(createApiKeyAction, initial);

  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-wrap items-center gap-3">
        <input
          name="name"
          required
          placeholder="Name, e.g. claude-code"
          aria-label="Key name"
          className="border-line focus:border-fg min-w-0 flex-1 border bg-transparent px-3 py-2 outline-none"
        />
        <button type="submit" disabled={pending} className="bg-fg text-bg px-4 py-2 disabled:opacity-50">
          {pending ? "Creating..." : "Create key"}
        </button>
      </form>
      <div aria-live="polite">
        {state.status === "error" && <p className="text-accent">{state.message}</p>}
        {state.status === "created" && (
          <div className="border-accent flex flex-col gap-2 border p-3">
            <p>
              Key <span className="font-medium">{state.name}</span> created. Copy it now; it won't be
              shown again.
            </p>
            <div className="flex items-center gap-3">
              <code className="min-w-0 flex-1 truncate">{state.token}</code>
              <CopyButton text={state.token} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
