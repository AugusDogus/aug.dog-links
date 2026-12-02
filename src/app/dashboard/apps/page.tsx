import { ApiKey } from "~/server/api-key";
import { ConnectedApps } from "~/server/connected-apps";
import { appContext } from "~/server/context";
import { requireOwner } from "~/server/session";
import { disconnectAppAction, revokeApiKeyAction } from "../actions";
import { CopyButton } from "../copy-button";
import { CreateKeyForm } from "./create-key-form";

const day = (date: Date) => date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export default async function AppsPage() {
  const session = await requireOwner();
  const ctx = appContext();
  const [apps, keys] = await Promise.all([ConnectedApps.list(ctx.db, session.user.id), ApiKey.list(ctx.db)]);
  const mcpUrl = `${ctx.shortOrigin}/mcp`;

  return (
    <main className="flex flex-col gap-12">
      <section className="flex flex-col gap-2">
        <h1 className="font-medium">Connected apps</h1>
        {apps.length === 0 ? (
          <div className="flex flex-col gap-3">
            <p className="text-muted">Add this link as an MCP server in an AI app.</p>
            <div className="border-line flex items-center gap-3 border px-3 py-2">
              <code className="min-w-0 flex-1 truncate">{mcpUrl}</code>
              <CopyButton text={mcpUrl} />
            </div>
          </div>
        ) : (
          <ul>
            {apps.map((app) => (
              <li key={app.id} className="border-line flex items-center gap-4 border-t py-3">
                <div className="flex min-w-0 flex-1 flex-col">
                  {app.uri ? (
                    <a href={app.uri} target="_blank" rel="noopener noreferrer" className="hover:text-accent w-fit">
                      {app.name}
                    </a>
                  ) : (
                    <span>{app.name}</span>
                  )}
                  <span className="text-muted">
                    {app.lastUsedAt ? `Last used ${day(app.lastUsedAt)}` : `Connected ${day(app.connectedAt)}`}
                  </span>
                </div>
                <form action={disconnectAppAction}>
                  <input type="hidden" name="id" value={app.id} />
                  <button type="submit" className="text-muted hover:text-accent">
                    disconnect
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-medium">API keys</h2>
        <CreateKeyForm />
        <ul>
          {keys.map((key) => (
            <li key={key.id} className="border-line flex items-center gap-4 border-t py-3">
              <div className="flex min-w-0 flex-1 flex-col">
                <span>{key.name}</span>
                <span className="text-muted">
                  {key.lastUsedAt ? `Last used ${day(key.lastUsedAt)}` : `Created ${day(key.createdAt)}`}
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
    </main>
  );
}
