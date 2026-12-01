import Link from "next/link";
import type { ReactNode } from "react";

import { requireOwner } from "~/server/session";
import { SignOutButton } from "./sign-out-button";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await requireOwner();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-10">
      <header className="flex items-center justify-between gap-4">
        <nav className="flex items-center gap-4">
          <Link href="/dashboard" className="font-medium">
            aug.dog
          </Link>
          <Link href="/dashboard/keys" className="text-muted hover:text-fg">
            api keys
          </Link>
        </nav>
        <div className="text-muted flex items-center gap-4">
          <span className="hidden sm:inline">{session.user.name}</span>
          <SignOutButton />
        </div>
      </header>
      {children}
    </div>
  );
}
