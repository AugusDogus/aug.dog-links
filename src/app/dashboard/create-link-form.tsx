"use client";

import { useActionState } from "react";

import { createLinkAction, type CreateLinkState } from "./actions";

const initial: CreateLinkState = { status: "idle" };

export function CreateLinkForm({ shortBase }: { shortBase: string }) {
  const [state, action, pending] = useActionState(createLinkAction, initial);
  const failed = state.status === "error" ? state : null;

  return (
    <form action={action} className="flex flex-col gap-3">
      <input
        name="url"
        required
        placeholder="https://example.com/long/url"
        // React resets the form after each action; keep input on errors.
        defaultValue={failed?.url}
        className="border-line focus:border-fg border bg-transparent px-3 py-2 outline-none"
        aria-label="Destination URL"
      />
      <div className="flex flex-wrap items-center gap-3">
        <label className="border-line focus-within:border-fg flex min-w-0 flex-1 items-center border px-3 py-2">
          <span className="text-muted shrink-0">{shortBase}</span>
          <input
            name="key"
            placeholder="random"
            defaultValue={failed?.key}
            className="min-w-0 flex-1 bg-transparent outline-none"
            aria-label="Short key (optional)"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="bg-fg text-bg px-4 py-2 disabled:opacity-50"
        >
          {pending ? "Shortening..." : "Shorten"}
        </button>
      </div>
      <p aria-live="polite" className="min-h-5">
        {failed && <span className="text-accent">{failed.message}</span>}
        {state.status === "created" && (
          <span className="text-muted">
            Created {shortBase}
            {state.key}
          </span>
        )}
      </p>
    </form>
  );
}
