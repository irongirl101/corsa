import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Link, useLoaderData } from "@remix-run/react";
import { useState } from "react";
import { LeaderboardPodium } from "~/components/LeaderboardPodium";
import { Circuit3D } from "~/components/three/Circuit3D";
import { Helmet3D } from "~/components/three/Helmet3D";
import {
  fetchJson,
  type LeaderboardEntry,
  type ProfileData,
  type RaceWeekend,
  type WeeklyPrediction,
} from "~/lib/api";
import { requireIdentity } from "~/lib/auth.server";

export const meta: MetaFunction = () => [
  { title: "CORSA // F1 Community Prediction Space" },
  { name: "description", content: "High-octane F1 weekly & championship predictions." },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const identity = await requireIdentity(request);
  const handle = identity.handle;
  try {
    const [weekends, lbCombined, lbWeekly, myPredictions, profileRes] = await Promise.all([
      fetchJson<RaceWeekend[]>("/api/weekends/"),
      fetchJson<{ entries: LeaderboardEntry[] }>("/api/leaderboard/?mode=combined"),
      fetchJson<{ entries: LeaderboardEntry[] }>("/api/leaderboard/?mode=weekly"),
      fetchJson<WeeklyPrediction[]>(`/api/predictions/weekly/?handle=${encodeURIComponent(handle)}`),
      fetchJson<ProfileData>(`/api/profile/${encodeURIComponent(handle)}/`).catch(() => null),
    ]);
    return json({
      handle,
      weekends,
      combinedEntries: lbCombined.entries,
      weeklyEntries: lbWeekly.entries,
      myPredictions,
      helmetConfig: profileRes?.profile.helmet_config,
      apiOnline: true,
    });
  } catch {
    return json({
      handle,
      weekends: [] as RaceWeekend[],
      combinedEntries: [] as LeaderboardEntry[],
      weeklyEntries: [] as LeaderboardEntry[],
      myPredictions: [] as WeeklyPrediction[],
      helmetConfig: undefined,
      apiOnline: false,
    });
  }
}

export default function Index() {
  const { handle, weekends, combinedEntries, weeklyEntries, myPredictions, helmetConfig, apiOnline } =
    useLoaderData<typeof loader>();
  const defaultWeekend = weekends.find((w) => w.status === "OPEN") || weekends[0];
  const [selectedWeekendId, setSelectedWeekendId] = useState<number>(defaultWeekend?.id || 0);
  const activeWeekend =
    weekends.find((w) => w.id === selectedWeekendId) || defaultWeekend;
  const slots: Array<"RACE_1" | "RACE_2" | "OUT_OF_POCKET"> = [
    "RACE_1",
    "RACE_2",
    "OUT_OF_POCKET",
  ];

  return (
    <div>
      {/* HERO: Deep Graphite + Team Accent + Floating 3D Cube */}
      <section className="lando-grid-bg relative overflow-hidden border-b border-white/10 bg-graphite-950 py-20 sm:py-24">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-12 px-6 lg:flex-row lg:items-center">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 border border-team-border bg-team-soft px-3 py-1 font-mono text-xs uppercase tracking-widest text-lime-acid">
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
                className="bg-lime-acid px-7 py-4 font-mono text-sm font-bold uppercase tracking-wider text-on-accent transition-transform hover:-translate-y-0.5"
              >
                Lock Weekend Picks →
              </Link>
              <Link
                to="/profile"
                className="border border-white/20 px-7 py-4 font-mono text-sm font-bold uppercase tracking-wider text-canvas-offwhite transition-colors hover:border-lime-acid hover:text-lime-acid"
              >
                Customize Team Theme
              </Link>
            </div>
          </div>

          {/* INTERACTIVE 3D RACING HELMET */}
          <div className="w-full lg:w-[400px] shrink-0">
            <Helmet3D className="h-72 sm:h-80 w-full" config={helmetConfig} />
            <div className="text-center font-mono text-[10px] uppercase tracking-widest text-canvas-silver">
              DRAG TO ORBIT // LIVE TEAM LIVERY
            </div>
          </div>
        </div>
      </section>

      {/* CORSA DASHBOARD: LEADERBOARD SO FAR (3D PODIUM) + YOUR PREDICTIONS */}
      <section className="border-b border-white/10 bg-graphite-950 py-14">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-lime-acid">
                LIVE SNAPSHOT // COMBINED &amp; WEEKLY
              </div>
              <h2 className="mt-1 font-display text-3xl font-extrabold uppercase sm:text-4xl">
                LEADERBOARD &amp; YOUR PICKS
              </h2>
            </div>
            <Link
              to={`/profile?handle=${encodeURIComponent(handle)}`}
              className="font-mono text-xs uppercase text-canvas-silver hover:text-lime-acid"
            >
              Viewing @{handle} →
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* LEFT: 3D PODIUM + TABLE */}
            <div className="lg:col-span-7">
              <LeaderboardPodium
                combinedEntries={combinedEntries}
                weeklyEntries={weeklyEntries}
                maxRows={5}
                showFooterLink
              />
            </div>

            {/* RIGHT: YOUR PREDICTIONS PANEL */}
            <div className="lg:col-span-5">
              <div className="h-full border border-white/10 bg-graphite-900 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div>
                      <div className="font-mono text-[11px] uppercase tracking-widest text-lime-acid">
                        YOUR PREDICTIONS
                      </div>
                      <h3 className="mt-0.5 font-display text-2xl font-extrabold uppercase">
                        @{handle}
                      </h3>
                    </div>
                    <Link
                      to={`/predictions?handle=${encodeURIComponent(handle)}`}
                      className="bg-lime-acid px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-on-accent"
                    >
                      Edit →
                    </Link>
                  </div>

                  <div className="mt-5 space-y-3">
                    {slots.map((slot) => {
                      const pick = myPredictions.find(
                        (p) =>
                          p.slot_type === slot &&
                          (!activeWeekend || p.weekend === activeWeekend.id)
                      );
                      return (
                        <div
                          key={slot}
                          className={`border p-4 transition-colors ${
                            pick
                              ? "border-team-border bg-team-surface"
                              : "border-dashed border-white/20 bg-graphite-950/60"
                          }`}
                        >
                          <div className="flex items-center justify-between font-mono text-[11px]">
                            <span className="font-bold text-lime-acid">{slot}</span>
                            {pick ? (
                              <span className="text-canvas-silver">STAKE {pick.stake_level}x</span>
                            ) : (
                              <span className="text-canvas-silver">OPEN</span>
                            )}
                          </div>
                          {pick ? (
                            <div className="mt-2 flex items-end justify-between gap-2">
                              <div>
                                <div className="font-display text-lg font-extrabold uppercase">
                                  {pick.driver_code
                                    ? `${pick.driver_code} · P${pick.predicted_position ?? "?"}`
                                    : pick.topic}
                                </div>
                                {pick.predicted_text && (
                                  <p className="mt-0.5 text-xs text-canvas-silver line-clamp-2">
                                    {pick.predicted_text}
                                  </p>
                                )}
                              </div>
                              <div className="font-mono text-xs font-bold text-lime-acid shrink-0">
                                +{pick.potential_points} PTS
                              </div>
                            </div>
                          ) : (
                            <Link
                              to={`/predictions?handle=${encodeURIComponent(handle)}`}
                              className="mt-2 inline-block font-mono text-xs text-canvas-silver hover:text-lime-acid"
                            >
                              + Lock a call for this slot →
                            </Link>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-6 border-t border-white/10 pt-4 flex items-center justify-between font-mono text-xs">
                  <span className="text-canvas-silver uppercase">
                    {activeWeekend ? activeWeekend.name : "2026 Season"}
                  </span>
                  <Link
                    to={`/predictions?handle=${encodeURIComponent(handle)}`}
                    className="text-lime-acid font-bold uppercase hover:underline"
                  >
                    Open Cockpit →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* EDITORIAL CANVAS: Warm Off-White Dualism Section */}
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
                OUT-OF-POCKET &amp; VAULT
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-canvas-silver">
                Every weekend gives you 1 wildcard slot for paddock lifestyle, technical upgrades, or
                random drops—plus a hidden season-long WDC &amp; WCC championship vault revealed at the
                finale.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ACTIVE WEEKEND + DYNAMIC REWARD BANDS */}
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
              <div className="flex flex-wrap items-end gap-6 font-mono text-xs">
                <label className="block">
                  <span className="block text-[10px] text-canvas-silver uppercase mb-1">
                    2027 Calendar Weekend
                  </span>
                  <select
                    value={activeWeekend.id}
                    onChange={(e) => setSelectedWeekendId(Number(e.target.value))}
                    className="border border-white/20 bg-graphite-950 px-3 py-2 text-xs text-canvas-offwhite focus:border-lime-acid focus:outline-none"
                  >
                    {weekends.map((w) => (
                      <option key={w.id} value={w.id}>
                        R{String(w.round_number).padStart(2, "0")} · {w.name} ({w.track.short_name})
                      </option>
                    ))}
                  </select>
                </label>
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

            <div className="mt-8 grid gap-6 lg:grid-cols-12 items-center">
              <div className="lg:col-span-4 border border-white/10 bg-graphite-950 p-4">
                <div className="font-mono text-[10px] uppercase tracking-widest text-lime-acid">
                  3D CIRCUIT // {activeWeekend.track.short_name}
                </div>
                <Circuit3D trackName={activeWeekend.track.short_name} className="h-48 w-full" />
              </div>

              <div className="lg:col-span-8 grid gap-4 sm:grid-cols-3">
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
          </div>
        </section>
      )}
    </div>
  );
}
