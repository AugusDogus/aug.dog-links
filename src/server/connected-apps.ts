import { and, desc, eq, max } from "drizzle-orm";

import type { Db } from "./db/client";
import { oauthAccessToken, oauthClient, oauthConsent, oauthRefreshToken } from "./db/schema";

/** An MCP app the owner approved through Better Auth's OAuth provider. */
export type ConnectedApp = {
  /** The consent id, which is what Disconnect removes. */
  id: string;
  name: string;
  /** Where the app says it lives. Registrant-chosen, so only https links are kept. */
  uri: string | null;
  connectedAt: Date;
  /** Latest token refresh, roughly hourly while the app is in use. */
  lastUsedAt: Date | null;
};

const httpsOnly = (value: string | null) => (value?.startsWith("https:") ? value : null);

/** Modeled on contacts.exchange's connected apps. */
export const ConnectedApps = {
  async list(db: Db, userId: string): Promise<ConnectedApp[]> {
    const [apps, refreshes] = await Promise.all([
      db
        .select({
          id: oauthConsent.id,
          clientId: oauthConsent.clientId,
          name: oauthClient.name,
          uri: oauthClient.uri,
          connectedAt: oauthConsent.createdAt,
        })
        .from(oauthConsent)
        .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
        .where(eq(oauthConsent.userId, userId))
        .orderBy(desc(oauthConsent.createdAt)),
      db
        .select({ clientId: oauthRefreshToken.clientId, at: max(oauthRefreshToken.createdAt) })
        .from(oauthRefreshToken)
        .where(eq(oauthRefreshToken.userId, userId))
        .groupBy(oauthRefreshToken.clientId),
    ]);
    const lastUsed = new Map(refreshes.map(({ clientId, at }) => [clientId, at]));
    return apps.map((app) => ({
      id: app.id,
      name: app.name || "Unnamed app",
      uri: httpsOnly(app.uri),
      connectedAt: app.connectedAt,
      lastUsedAt: lastUsed.get(app.clientId) ?? null,
    }));
  },

  /** Revokes the consent and every token the app holds. False if it was already gone. */
  async disconnect(db: Db, userId: string, consentId: string): Promise<boolean> {
    const [consent] = await db
      .select({ clientId: oauthConsent.clientId })
      .from(oauthConsent)
      .where(and(eq(oauthConsent.id, consentId), eq(oauthConsent.userId, userId)));
    if (!consent) return false;
    await db.batch([
      db
        .delete(oauthAccessToken)
        .where(and(eq(oauthAccessToken.userId, userId), eq(oauthAccessToken.clientId, consent.clientId))),
      db
        .delete(oauthRefreshToken)
        .where(and(eq(oauthRefreshToken.userId, userId), eq(oauthRefreshToken.clientId, consent.clientId))),
      db.delete(oauthConsent).where(eq(oauthConsent.id, consentId)),
    ]);
    return true;
  },

  /**
   * Access tokens are self-contained JWTs that stay valid until they expire, so
   * /mcp checks this to make Disconnect take effect immediately.
   */
  async isConnected(db: Db, userId: string, clientId: string): Promise<boolean> {
    const [row] = await db
      .select({ id: oauthConsent.id })
      .from(oauthConsent)
      .where(and(eq(oauthConsent.userId, userId), eq(oauthConsent.clientId, clientId)));
    return row !== undefined;
  },
} as const;
