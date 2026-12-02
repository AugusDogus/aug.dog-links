import { headers } from "next/headers";

import { auth } from "~/server/auth";
import { requireOwner } from "~/server/session";
import { ConsentButtons } from "./consent-buttons";

/** Where an MCP client's authorization request lands for the owner's approval. */
export default async function ConsentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireOwner();
  const params = await searchParams;
  const clientId = typeof params.client_id === "string" ? params.client_id : "";
  const scopes = typeof params.scope === "string" ? params.scope.split(" ").filter(Boolean) : [];

  const client = clientId
    ? await auth.api
        .getOAuthClientPublic({ query: { client_id: clientId }, headers: await headers() })
        .catch(() => null)
    : null;
  const name = client?.client_name ?? clientId ?? "An app";

  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-4 py-24">
      <h1 className="font-medium">aug.dog</h1>
      <p>
        <span className="font-medium">{name}</span> wants to manage your aug.dog links over MCP: list,
        create and delete links and read their click stats.
      </p>
      {client?.client_uri && <p className="text-muted truncate">{client.client_uri}</p>}
      {scopes.length > 0 && <p className="text-muted">Scopes: {scopes.join(", ")}</p>}
      <ConsentButtons />
    </main>
  );
}
