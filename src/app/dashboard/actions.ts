"use server";

import { revalidatePath } from "next/cache";

import { ApiKey } from "~/server/api-key";
import { ConnectedApps } from "~/server/connected-apps";
import { appContext } from "~/server/context";
import { LinkOps } from "~/server/link-ops";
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

  const result = await LinkOps.create(appContext(), { url, key });
  if (result.isErr()) {
    return { status: "error", message: result.error.message, url, key };
  }

  revalidatePath("/dashboard");
  return { status: "created", key: result.value.key };
}

export async function deleteLinkAction(formData: FormData): Promise<void> {
  await requireOwner();
  const key = field(formData, "key");
  // A missing link was already deleted, e.g. from another tab or the API.
  if (key) await LinkOps.remove(appContext(), key);
  revalidatePath("/dashboard");
}

export type CreateKeyState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "created"; name: string; token: string };

export async function createApiKeyAction(
  _previous: CreateKeyState,
  formData: FormData,
): Promise<CreateKeyState> {
  await requireOwner();
  const name = field(formData, "name").trim();
  if (!name) return { status: "error", message: "Name the key." };
  const { token, key } = await ApiKey.create(appContext().db, { name });
  revalidatePath("/dashboard/apps");
  return { status: "created", name: key.name, token };
}

export async function disconnectAppAction(formData: FormData): Promise<void> {
  const session = await requireOwner();
  const id = field(formData, "id");
  // Already gone (e.g. disconnected in another tab) needs no message.
  if (id) await ConnectedApps.disconnect(appContext().db, session.user.id, id);
  revalidatePath("/dashboard/apps");
}

export async function revokeApiKeyAction(formData: FormData): Promise<void> {
  await requireOwner();
  const id = field(formData, "id");
  if (id) await ApiKey.revoke(appContext().db, id);
  revalidatePath("/dashboard/apps");
}
