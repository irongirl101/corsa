import type { MetaFunction } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Link, useLoaderData } from "@remix-run/react";
import { Trophy3D } from "~/components/three/Trophy3D";
import { fetchJson, type LeaderboardEntry } from "~/lib/api";

export const meta: MetaFunction = () => [
  { title: "WCC Digital Trophy // CORSA.F1" },
];

export async function loader() {
  try {
    const [combined, weekly] = await Promise.all([
      fetchJson<{ entries: LeaderboardEntry[] }>("/api/leaderboard/?mode=combined"),
      fetchJson<{ entries: LeaderboardEntry[] }>("/api/leaderboard/?mode=weekly"),
    ]);
    return json({
      combinedLeader: combined.entries[0] || null,
      weeklyLeader: weekly.entries[0] || null,
      topThree: combined.entries.slice(0, 3),
      error: null,
    });
  } catch (err) {
    return json({
      combinedLeader: null as LeaderboardEntry | null,
      weeklyLeader: null as LeaderboardEntry | null,
      topThree: [] as LeaderboardEntry[],
      error: err instanceof Error ? err.message : "Backend unreachable",
    });
  }
}

export default function LeaderboardTrophyPage() {
  const { combinedLeader, weeklyLeader, topThree, error } = useLoaderData<typeof loader>();

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-8 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-lime-acid">
            2026 CHAMPIONSHIP // DIGITAL WCC TROPHY
          </div>
          <h1 className="mt-2 font-display text-4xl font-extrabold uppercase sm:text-5xl">
            THE CORSA TROPHY
          </h1>
          <p className="mt-2 max-w-xl text-sm text-canvas-silver">
            The highest point scorer at the end of the 2026 season gets their handle permanently
            etched onto the Corsa WCC-style digital trophy.
          </p>
        </div>

        <Link
          to="/leaderboard"
          className="border border-white/20 px-5 py-3 font-mono text-xs font-bold uppercase text-canvas-offwhite hover:border-lime-acid hover:text-lime-acid"
        >
          ← Back to Leaderboard
        </Link>
      </div>

      {error && (
        <div className="mt-6 border border-red-500/40 bg-red-500/10 p-4 font-mono text-xs text-red-300">
          {error}
        </div>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-12 items-center">
        {/* 3D TROPHY STAGE */}
        <div className="lg:col-span-7 border border-team-border bg-team-surface p-6">
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="text-lime-acid font-bold uppercase">
              CURRENTLY ETCHED // @{combinedLeader?.handle || "TBD"}
            </span>
            <span className="text-canvas-silver">DRAG TO ORBIT</span>
          </div>
          <Trophy3D
            leaderHandle={combinedLeader?.handle || "CORSA_2026"}
            leaderPoints={combinedLeader?.total_points || 0}
            className="h-[440px] w-full"
          />
        </div>

        {/* CHAMPIONSHIP PLAQUE DETAILS */}
        <div className="lg:col-span-5 space-y-5">
          <div className="border border-lime-acid/40 bg-graphite-900 p-6">
            <div className="font-mono text-xs uppercase tracking-widest text-lime-acid">
              COMBINED LEADER (P1)
            </div>
            {combinedLeader ? (
              <>
                <div className="mt-2 font-display text-3xl font-extrabold uppercase">
                  {combinedLeader.display_name}
                </div>
                <div className="font-mono text-xs text-canvas-silver">
                  @{combinedLeader.handle} · {combinedLeader.favorite_team_name || "Independent"}
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-display text-5xl font-extrabold text-lime-acid">
                    {combinedLeader.total_points}
                  </span>
                  <span className="font-mono text-xs text-canvas-silver">TOTAL PTS</span>
                </div>
              </>
            ) : (
              <div className="mt-2 font-mono text-xs text-canvas-silver">No leader yet.</div>
            )}
          </div>

          <div className="border border-white/10 bg-graphite-900 p-6">
            <div className="font-mono text-xs uppercase tracking-widest text-canvas-silver">
              WEEKLY PACE LEADER
            </div>
            {weeklyLeader ? (
              <div className="mt-2 flex items-center justify-between">
                <div>
                  <div className="font-display text-xl font-bold uppercase">
                    {weeklyLeader.display_name}
                  </div>
                  <div className="font-mono text-xs text-canvas-silver">
                    @{weeklyLeader.handle}
                  </div>
                </div>
                <div className="font-display text-3xl font-extrabold text-lime-acid">
                  {weeklyLeader.weekly_points} <span className="font-mono text-[10px] text-canvas-silver">PTS</span>
                </div>
              </div>
            ) : (
              <div className="mt-2 font-mono text-xs text-canvas-silver">—</div>
            )}
          </div>

          <div className="border border-white/10 bg-graphite-900 p-6">
            <div className="font-mono text-xs uppercase tracking-widest text-canvas-silver mb-3">
              PODIUM CONTENDERS
            </div>
            <div className="space-y-2 font-mono text-xs">
              {topThree.map((entry) => (
                <Link
                  key={entry.id}
                  to={`/profile?handle=${encodeURIComponent(entry.handle)}`}
                  className="flex items-center justify-between border border-white/10 bg-graphite-950 px-4 py-2.5 hover:border-lime-acid"
                >
                  <span>
                    <span className="text-lime-acid font-bold mr-2">P{entry.rank}</span>
                    {entry.display_name}
                  </span>
                  <span className="font-bold text-lime-acid">{entry.total_points} PTS</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
