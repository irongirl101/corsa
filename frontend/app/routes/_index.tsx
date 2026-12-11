import type { MetaFunction } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Link, useLoaderData } from "@remix-run/react";
import { fetchJson, type LeaderboardEntry, type RaceWeekend } from "~/lib/api";

export const meta: MetaFunction = () => [
  { title: "CORSA // F1 Community Prediction Space" },
  { name: "description", content: "High-octane F1 weekly & championship predictions." },
];

export async function loader() {
  try {
    const [weekends, lb] = await Promise.all([
      fetchJson<RaceWeekend[]>("/api/weekends/"),
      fetchJson<{ entries: LeaderboardEntry[] }>("/api/leaderboard/"),
    ]);
    return json({ weekends, topEntries: lb.entries.slice(0, 3), apiOnline: true });
  } catch {
    return json({ weekends: [] as RaceWeekend[], topEntries: [] as LeaderboardEntry[], apiOnline: false });
  }
}

export default function Index() {
  const { weekends, topEntries, apiOnline } = useLoaderData<typeof loader>();
  const activeWeekend = weekends.find((w) => w.status === "OPEN") || weekends[0];

  return (
    <div>
      <section className="lando-grid-bg relative overflow-hidden border-b border-white/10 bg-graphite-950 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-6 inline-flex items-center gap-2 border border-lime-acid/40 bg-lime-acid/10 px-3 py-1 font-mono text-xs uppercase tracking-widest text-lime-acid">
            <span className="h-2 w-2 rounded-full bg-lime-acid animate-pulse" />
            {apiOnline ? "2026 SEASON // TELEMETRY ONLINE" : "2026 SEASON // START BACKEND TO SYNC"}
          </div>

          <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.92] tracking-tight sm:text-7xl lg:text-8xl">
            PREDICT THE <br />
            <span className="text-lime-acid">GRID.</span> OWN THE <br />
            CHAMPIONSHIP.
          </h1>

          <p className="mt-6 max-w-2xl text-base text-canvas-silver sm:text-lg">
            Two race calls. One out-of-pocket wildcard. Powered by historical track telemetry,
            qualifying pace, and dynamic pre-FP1 reward bands.
          </p>

          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              to="/predictions"
              className="bg-lime-acid px-7 py-4 font-mono text-sm font-bold uppercase tracking-wider text-graphite-950 transition-transform hover:-translate-y-0.5"
            >
              Lock Weekend Picks →
            </Link>
            <Link
              to="/leaderboard"
              className="border border-white/20 px-7 py-4 font-mono text-sm font-bold uppercase tracking-wider text-canvas-offwhite transition-colors hover:border-lime-acid hover:text-lime-acid"
            >
              View Standings
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-canvas-offwhite text-graphite-950 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="border-2 border-graphite-950 p-8">
              <div className="font-mono text-xs font-bold uppercase tracking-widest text-canvas-slate">
                01 // ON TRACK
              </div>
              <h2 className="mt-3 font-display text-3xl font-extrabold uppercase tracking-tight">
                WEEKLY TELEMETRY PICKS
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-canvas-slate">
                Submit up to 2 race-related calls before FP1 ends—Qualifying pace, Race finish,
                DOTD, or Safety Cars. Our Python analysis engine weighs track overtaking difficulty,
                DNF rate, and penalties to price your reward.
              </p>
            </div>

            <div className="border-2 border-graphite-950 bg-graphite-950 p-8 text-canvas-offwhite">
              <div className="font-mono text-xs font-bold uppercase tracking-widest text-lime-acid">
                02 // OFF TRACK
              </div>
              <h2 className="mt-3 font-display text-3xl font-extrabold uppercase tracking-tight">
                OUT-OF-POCKET & VAULT
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-canvas-silver">
                Every weekend gives you 1 wildcard slot for paddock lifestyle, technical upgrades, or
                random drops—plus a hidden season-long WDC & WCC championship vault revealed at the
                finale.
              </p>
            </div>
          </div>
        </div>
      </section>

      {activeWeekend && (
        <section className="border-t border-white/10 bg-graphite-900 py-16">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
              <div>
                <div className="font-mono text-xs uppercase tracking-widest text-lime-acid">
                  ROUND {String(activeWeekend.round_number).padStart(2, "0")} // {activeWeekend.status}
                </div>
                <h2 className="mt-1 font-display text-3xl font-extrabold uppercase sm:text-4xl">
                  {activeWeekend.name}
                </h2>
                <p className="mt-1 font-mono text-xs text-canvas-silver">
                  {activeWeekend.track.name} · {activeWeekend.track.country} · LAST WINNER:{" "}
                  <span className="text-canvas-offwhite">{activeWeekend.track.last_winner || "TBD"}</span>
                </p>
              </div>
              <div className="flex gap-6 font-mono text-xs">
                <div>
                  <div className="text-canvas-silver">OVERTAKE DIFF</div>
                  <div className="text-lg font-bold text-lime-acid">
                    {Math.round(activeWeekend.track.overtaking_difficulty * 100)}%
                  </div>
                </div>
                <div>
                  <div className="text-canvas-silver">DNF RATE</div>
                  <div className="text-lg font-bold text-canvas-offwhite">
                    {Math.round(activeWeekend.track.dnf_rate * 100)}%
                  </div>
                </div>
                <div>
                  <div className="text-canvas-silver">TRACK MULT</div>
                  <div className="text-lg font-bold text-lime-acid">
                    {activeWeekend.track.reward_multiplier}x
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {Object.entries(activeWeekend.dynamic_reward_pool || {}).map(([band, info]) => (
                <div key={band} className="border border-white/10 bg-graphite-950 p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold uppercase tracking-widest text-lime-acid">
                      {band}
                    </span>
                    <span className="font-mono text-xs text-canvas-silver">
                      INDEX {info.range[0]}–{info.range[1]}
                    </span>
                  </div>
                  <div className="mt-4 font-display text-4xl font-extrabold">
                    +{info.base_points} <span className="text-sm font-mono text-canvas-silver">PTS BASE</span>
                  </div>
                  <p className="mt-2 text-xs text-canvas-silver">{info.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {topEntries.length > 0 && (
        <section className="border-t border-white/10 bg-graphite-950 py-16">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-extrabold uppercase">
                PADDOCK LEADERS
              </h2>
              <Link to="/leaderboard" className="font-mono text-xs uppercase text-lime-acid hover:underline">
                Full Standings →
              </Link>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {topEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="border border-white/10 bg-graphite-900 p-6 flex items-center justify-between"
                >
                  <div>
                    <div className="font-mono text-xs text-lime-acid">P{entry.rank}</div>
                    <div className="mt-1 font-display text-xl font-bold uppercase">
                      {entry.display_name}
                    </div>
                    <div className="font-mono text-xs text-canvas-silver">@{entry.handle}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-3xl font-extrabold text-lime-acid">
                      {entry.total_points}
                    </div>
                    <div className="font-mono text-[10px] text-canvas-silver">PTS</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
