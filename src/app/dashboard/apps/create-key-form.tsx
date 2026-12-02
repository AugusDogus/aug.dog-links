"use client";

import { useActionState } from "react";

import { createApiKeyAction, type CreateKeyState } from "../actions";
import { CopyButton } from "../copy-button";

const initial: CreateKeyState = { status: "idle" };

export function CreateKeyForm() {
  const [state, action, pending] = useActionState(createApiKeyAction, initial);

  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex items-center gap-3">
        <input
          name="name"
          required
          placeholder="Key name"
          aria-label="Key name"
          className="border-line focus:border-fg min-w-0 flex-1 border bg-transparent px-3 py-2 outline-none"
        />
        <button type="submit" disabled={pending} className="bg-fg text-bg px-4 py-2 disabled:opacity-50">
          Create
        </button>
      </form>
      <div aria-live="polite">
        {state.status === "error" && <p className="text-accent">{state.message}</p>}
        {state.status === "created" && (
          <div className="border-accent flex flex-col gap-1 border px-3 py-2">
            <span className="text-muted">Copy it now. It won&apos;t be shown again.</span>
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
