import { notFound } from "next/navigation";

import type { Breakdown } from "~/server/click";
import { appContext } from "~/server/context";
import { LinkOps } from "~/server/link-ops";

const WINDOW_DAYS = 30;

export default async function LinkStatsPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  const ctx = appContext();
  const result = await LinkOps.stats(ctx, decodeURIComponent(key), { days: WINDOW_DAYS });
  if (result.isErr()) notFound();
  const stats = result.value;
  const link = stats.link;
  const host = new URL(ctx.shortOrigin).host;
  const peak = Math.max(1, ...stats.byDay.map((day) => day.clicks));

  return (
    <main className="flex flex-col gap-10">
      <section className="flex flex-col gap-1">
        <h1 className="font-medium">
          {host}/{link.key}
        </h1>
        <a href={link.url} className="text-muted hover:text-fg truncate">
          {link.url}
        </a>
      </section>

      <section className="flex gap-10">
        <Stat label={`clicks, last ${WINDOW_DAYS} days`} value={stats.total} />
        <Stat label="unique visitors" value={stats.uniqueVisitors} />
      </section>

      <section className="flex flex-col gap-2">
        <div
          className="flex h-32 items-end gap-px"
          role="img"
          aria-label={`Clicks per day for the last ${WINDOW_DAYS} days`}
        >
          {stats.byDay.map((day) => (
            <div
              key={day.day}
              title={`${day.day}: ${day.clicks}`}
              className="bg-bar hover:bg-accent min-h-px flex-1"
              style={{ height: `${(day.clicks / peak) * 100}%` }}
            />
          ))}
        </div>
        <div className="text-muted flex justify-between text-xs">
          <span>{stats.byDay[0]?.day}</span>
          <span>{stats.byDay.at(-1)?.day}</span>
        </div>
      </section>

      <section className="grid gap-8 sm:grid-cols-2">
        <BreakdownList title="Referrers" rows={stats.referers} />
        <BreakdownList title="Countries" rows={stats.countries} />
        <BreakdownList title="Cities" rows={stats.cities} />
        <BreakdownList title="Devices" rows={stats.devices} />
        <BreakdownList title="Browsers" rows={stats.browsers} />
        <BreakdownList title="Operating systems" rows={stats.os} />
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col">
      <span className="text-2xl tabular-nums">{value}</span>
      <span className="text-muted">{label}</span>
    </div>
  );
}

function BreakdownList({ title, rows }: { title: string; rows: Breakdown }) {
  const top = Math.max(1, ...rows.map((row) => row.clicks));
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-muted">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-muted">No clicks yet.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {rows.map((row) => (
            <li key={row.label} className="relative flex justify-between gap-4 px-2 py-1">
              <span
                className="bg-bar/40 absolute inset-y-0 left-0"
                style={{ width: `${(row.clicks / top) * 100}%` }}
                aria-hidden
              />
              <span className="relative truncate">{row.label}</span>
              <span className="relative tabular-nums">{row.clicks}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
