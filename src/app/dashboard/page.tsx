import NextLink from "next/link";

import { env } from "~/env";
import { db } from "~/server/db";
import { Link } from "~/server/link";
import { deleteLinkAction } from "./actions";
import { CopyButton } from "./copy-button";
import { CreateLinkForm } from "./create-link-form";

export default async function DashboardPage() {
  const links = await Link.listWithCounts(db);
  const origin = new URL(env.BETTER_AUTH_URL);
  const shortBase = `${origin.host}/`;

  return (
    <main className="flex flex-col gap-10">
      <CreateLinkForm shortBase={shortBase} />

      <section className="flex flex-col">
        <h2 className="text-muted mb-2">
          {links.length} {links.length === 1 ? "link" : "links"}
        </h2>
        {links.length === 0 && (
          <p className="text-muted border-line border-t py-4">
            No links yet. Paste a URL above to make one.
          </p>
        )}
        <ul>
          {links.map((link) => (
            <li
              key={link.id}
              className="border-line flex items-center gap-4 border-t py-3"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <NextLink
                  href={`/dashboard/${encodeURIComponent(link.key)}`}
                  className="hover:text-accent w-fit font-medium"
                >
                  {shortBase}
                  {link.key}
                </NextLink>
                <span className="text-muted truncate">{link.url}</span>
              </div>
              <NextLink
                href={`/dashboard/${encodeURIComponent(link.key)}`}
                className="text-muted hover:text-fg shrink-0 tabular-nums"
              >
                {link.clicks} {link.clicks === 1 ? "click" : "clicks"}
              </NextLink>
              <CopyButton text={`${origin.origin}/${link.key}`} />
              <form action={deleteLinkAction}>
                <input type="hidden" name="id" value={link.id} />
                <button type="submit" className="text-muted hover:text-accent">
                  delete
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
