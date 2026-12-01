"use server";

import { revalidatePath } from "next/cache";

import { env } from "~/env";
import { db } from "~/server/db";
import { Link } from "~/server/link";
import { requireOwner } from "~/server/session";

export type CreateLinkState =
  | { status: "idle" }
  | { status: "error"; message: string; url: string; key: string }
  | { status: "created"; key: string };

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function createLinkAction(
  _previous: CreateLinkState,
  formData: FormData,
): Promise<CreateLinkState> {
  await requireOwner();
  const url = field(formData, "url");
  const key = field(formData, "key");

  const result = await Link.create(db, {
    url,
    key,
    shortHost: new URL(env.BETTER_AUTH_URL).host,
  });
  if (result.isErr()) {
    return { status: "error", message: result.error.message, url, key };
  }

  revalidatePath("/dashboard");
  return { status: "created", key: result.value.key };
}

export async function deleteLinkAction(formData: FormData): Promise<void> {
  await requireOwner();
  const id = field(formData, "id");
  if (id) await Link.remove(db, id);
  revalidatePath("/dashboard");
}
