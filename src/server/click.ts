import { and, count, countDistinct, desc, eq, gte, sql, type SQL } from "drizzle-orm";
import type { AnySQLiteColumn } from "drizzle-orm/sqlite-core";

import type { ClickData } from "~/lib/click-event";
import type { Db } from "./db/client";
import { click } from "./db/schema";

export type Breakdown = { label: string; clicks: number }[];

export type ClickStats = {
  total: number;
  uniqueVisitors: number;
  /** One entry per UTC day in the window, oldest first, zero-filled. */
  byDay: { day: string; clicks: number }[];
  referers: Breakdown;
  countries: Breakdown;
  cities: Breakdown;
  devices: Breakdown;
  browsers: Breakdown;
  os: Breakdown;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const TOP_N = 10;

function utcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export const Click = {
  async record(
    db: Db,
    linkId: string,
    data: ClickData,
    timestamp: Date = new Date(),
  ): Promise<void> {
    await db
      .insert(click)
      .values({ id: crypto.randomUUID(), linkId, timestamp, ...data });
  },

  async statsFor(
    db: Db,
    linkId: string,
    { days }: { days: number },
  ): Promise<ClickStats> {
    const startOfToday = new Date(`${utcDay(new Date())}T00:00:00.000Z`);
    const since = new Date(startOfToday.getTime() - (days - 1) * DAY_MS);
    const inWindow = and(eq(click.linkId, linkId), gte(click.timestamp, since));

    const breakdown = (column: SQL | AnySQLiteColumn): Promise<Breakdown> =>
      db
        .select({ label: sql<string>`${column}`, clicks: count() })
        .from(click)
        .where(inWindow)
        .groupBy(column)
        .orderBy(desc(count()), sql`${column}`)
        .limit(TOP_N);

    const dayExpr = sql<string>`strftime('%Y-%m-%d', ${click.timestamp} / 1000, 'unixepoch')`;

    const [totals, perDay, referers, countries, cities, devices, browsers, os] =
      await Promise.all([
        db
          .select({
            total: count(),
            uniqueVisitors: countDistinct(click.identityHash),
          })
          .from(click)
          .where(inWindow),
        db
          .select({ day: dayExpr, clicks: count() })
          .from(click)
          .where(inWindow)
          .groupBy(dayExpr),
        breakdown(click.refererDomain),
        breakdown(click.country),
        breakdown(sql`${click.city} || ', ' || ${click.country}`),
        breakdown(click.device),
        breakdown(click.browser),
        breakdown(click.os),
      ]);

    const clicksByDay = new Map(perDay.map((row) => [row.day, row.clicks]));
    const byDay = Array.from({ length: days }, (_, i) => {
      const day = utcDay(new Date(since.getTime() + i * DAY_MS));
      return { day, clicks: clicksByDay.get(day) ?? 0 };
    });

    return {
      total: totals[0]?.total ?? 0,
      uniqueVisitors: totals[0]?.uniqueVisitors ?? 0,
      byDay,
      referers,
      countries,
      cities,
      devices,
      browsers,
      os,
    };
  },
} as const;
