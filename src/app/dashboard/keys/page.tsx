import { ApiKey } from "~/server/api-key";
import { appContext } from "~/server/context";
import { revokeApiKeyAction } from "../actions";
import { CreateKeyForm } from "./create-key-form";

function when(date: Date | null): string {
  return date ? date.toISOString().slice(0, 16).replace("T", " ") + " UTC" : "never";
}

export default async function KeysPage() {
  const ctx = appContext();
  const keys = await ApiKey.list(ctx.db);
  const origin = ctx.shortOrigin;

  return (
    <main className="flex flex-col gap-10">
      <section className="flex flex-col gap-3">
        <h1 className="font-medium">API keys</h1>
        <p className="text-muted">
          Keys give agents and scripts full access to your links over the REST API and the MCP
          server. Send them as <code>Authorization: Bearer &lt;key&gt;</code>. MCP clients that can
          open a browser don&apos;t need one: they sign in with OAuth and you approve them.
        </p>
        <CreateKeyForm />
      </section>

      <section className="flex flex-col">
        <h2 className="text-muted mb-2">
          {keys.length} {keys.length === 1 ? "key" : "keys"}
        </h2>
        {keys.length === 0 && <p className="text-muted border-line border-t py-4">No keys yet.</p>}
        <ul>
          {keys.map((key) => (
            <li key={key.id} className="border-line flex items-center gap-4 border-t py-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-medium">{key.name}</span>
                <span className="text-muted truncate">
                  {key.prefix}... · created {when(key.createdAt)} · last used {when(key.lastUsedAt)}
                </span>
              </div>
              <form action={revokeApiKeyAction}>
                <input type="hidden" name="id" value={key.id} />
                <button type="submit" className="text-muted hover:text-accent">
                  revoke
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-muted">Connect</h2>
        <Snippet title="MCP server (streamable HTTP)" code={`${origin}/mcp`} />
        <Snippet
          title="Claude Code (OAuth: signs in through your browser, no key)"
          code={`claude mcp add --transport http aug-dog ${origin}/mcp`}
        />
        <Snippet
          title="Claude Code (API key, for headless use)"
          code={`claude mcp add --transport http aug-dog ${origin}/mcp --header "Authorization: Bearer <key>"`}
        />
        <Snippet title="REST API (OpenAPI)" code={`${origin}/api/v1/openapi.json`} />
        <Snippet
          title="Example"
          code={`curl -X POST ${origin}/api/v1/links \\\n  -H "Authorization: Bearer <key>" -H "content-type: application/json" \\\n  -d '{"url": "https://example.com", "key": "ex"}'`}
        />
      </section>
    </main>
  );
}

function Snippet({ title, code }: { title: string; code: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-muted">{title}</span>
      <pre className="border-line overflow-x-auto border px-3 py-2 text-xs">{code}</pre>
    </div>
  );
}
