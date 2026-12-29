import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Form, Link, useLoaderData } from "@remix-run/react";
import { LeaderboardPodium } from "~/components/LeaderboardPodium";
import {
  fetchJson,
  type LeaderboardEntry,
  type LeaderboardGroup,
} from "~/lib/api";

export const meta: MetaFunction = () => [
  { title: "Leaderboard // CORSA.F1" },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const q = url.searchParams.get("q") || "";
  const group = url.searchParams.get("group") || "";
  const combinedParams = new URLSearchParams({ mode: "combined" });
  const weeklyParams = new URLSearchParams({ mode: "weekly" });
  if (q) {
    combinedParams.set("q", q);
    weeklyParams.set("q", q);
  }
  if (group) {
    combinedParams.set("group", group);
    weeklyParams.set("group", group);
  }

  try {
    const [combined, weekly] = await Promise.all([
      fetchJson<{ entries: LeaderboardEntry[]; groups: LeaderboardGroup[] }>(
        `/api/leaderboard/?${combinedParams.toString()}`
      ),
      fetchJson<{ entries: LeaderboardEntry[] }>(
        `/api/leaderboard/?${weeklyParams.toString()}`
      ),
    ]);
    return json({
      entries: combined.entries,
      weeklyEntries: weekly.entries,
      groups: combined.groups,
      q,
      group,
      error: null,
    });
  } catch (err) {
    return json({
      entries: [] as LeaderboardEntry[],
      weeklyEntries: [] as LeaderboardEntry[],
      groups: [] as LeaderboardGroup[],
      q,
      group,
      error: err instanceof Error ? err.message : "Backend unreachable",
    });
  }
}

export default function LeaderboardPage() {
  const { entries, weeklyEntries, groups, q, group, error } = useLoaderData<typeof loader>();

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-lime-acid">
            2026 WCC TROPHY RACE
          </div>
          <h1 className="mt-2 font-display text-4xl font-extrabold uppercase sm:text-5xl">
            LEADERBOARD
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <Link
            to="/leaderboard/trophy"
            className="border border-lime-acid bg-team-soft px-4 py-2.5 font-mono text-xs font-bold uppercase text-lime-acid hover:bg-lime-acid hover:text-on-accent transition-colors"
          >
            3D WCC Trophy →
          </Link>
          <Form method="get" className="flex flex-1 md:w-80 gap-2">
            {group && <input type="hidden" name="group" value={group} />}
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search predictor handle or name..."
              className="flex-1 border border-white/20 bg-graphite-900 px-4 py-2.5 font-mono text-xs text-canvas-offwhite focus:border-lime-acid focus:outline-none"
            />
            <button
              type="submit"
              className="bg-lime-acid px-5 py-2.5 font-mono text-xs font-bold uppercase text-on-accent"
            >
              Search
            </button>
          </Form>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          to={q ? `/leaderboard?q=${encodeURIComponent(q)}` : "/leaderboard"}
          className={`px-4 py-2 font-mono text-xs uppercase border ${
            !group
              ? "border-lime-acid bg-lime-acid text-on-accent font-bold"
              : "border-white/20 text-canvas-silver hover:border-white/40"
          }`}
        >
          All Predictors
        </Link>
        {groups.map((g) => (
          <Link
            key={g.id}
            to={`/leaderboard?group=${encodeURIComponent(g.slug)}${
              q ? `&q=${encodeURIComponent(q)}` : ""
            }`}
            className={`px-4 py-2 font-mono text-xs uppercase border ${
              group === g.slug
                ? "border-lime-acid bg-lime-acid text-on-accent font-bold"
                : "border-white/20 text-canvas-silver hover:border-white/40"
            }`}
          >
            {g.name} ({g.member_count})
          </Link>
        ))}
      </div>

      {error && (
        <div className="mt-6 border border-red-500/40 bg-red-500/10 p-4 font-mono text-xs text-red-300">
          {error}
        </div>
      )}

      {/* 3D PODIUM + COMBINED/WEEKLY SWITCHER */}
      <div className="mt-8">
        <LeaderboardPodium
          combinedEntries={entries}
          weeklyEntries={weeklyEntries}
          maxRows={0}
        />
      </div>

      {/* FULL STANDINGS BREAKDOWN TABLE */}
      <div className="mt-8 overflow-x-auto border border-white/10 bg-graphite-900">
        <table className="w-full text-left font-mono text-xs">
          <thead className="border-b border-white/10 bg-graphite-950 text-canvas-silver uppercase">
            <tr>
              <th className="px-5 py-4">POS</th>
              <th className="px-5 py-4">PREDICTOR</th>
              <th className="px-5 py-4">TEAM / FAV</th>
              <th className="px-5 py-4 text-right">WEEKLY</th>
              <th className="px-5 py-4 text-right">YEARLY</th>
              <th className="px-5 py-4 text-right">STREAK</th>
              <th className="px-5 py-4 text-right text-lime-acid">TOTAL PTS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {entries.map((entry) => (
              <tr key={entry.id} className="hover:bg-white/5 transition-colors">
                <td className="px-5 py-4 font-bold text-lime-acid">
                  {String(entry.rank).padStart(2, "0")}
                </td>
                <td className="px-5 py-4">
                  <Link
                    to={`/profile?handle=${encodeURIComponent(entry.handle)}`}
                    className="group block"
                  >
                    <div className="font-sans text-sm font-bold text-canvas-offwhite group-hover:text-lime-acid">
                      {entry.display_name}
                    </div>
                    <div className="text-[11px] text-canvas-silver">@{entry.handle}</div>
                  </Link>
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    {entry.favorite_team_short && (
                      <span
                        className="px-2 py-0.5 text-[10px] font-bold text-graphite-950"
                        style={{
                          backgroundColor: entry.favorite_team_color || "var(--corsa-accent)",
                        }}
                      >
                        {entry.favorite_team_short}
                      </span>
                    )}
                    {entry.favorite_driver_code && (
                      <span className="border border-white/20 px-2 py-0.5 text-[11px]">
                        {entry.favorite_driver_code}
                      </span>
                    )}
                    {!entry.favorite_team_short && !entry.favorite_driver_code && "—"}
                  </div>
                </td>
                <td className="px-5 py-4 text-right">{entry.weekly_points}</td>
                <td className="px-5 py-4 text-right">{entry.yearly_points}</td>
                <td className="px-5 py-4 text-right">{entry.streak}🔥</td>
                <td className="px-5 py-4 text-right font-display text-lg font-extrabold text-lime-acid">
                  {entry.total_points}
                </td>
              </tr>
            ))}
            {entries.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-canvas-silver">
                  No predictors matched your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
