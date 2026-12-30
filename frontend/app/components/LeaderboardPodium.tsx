import { Link } from "@remix-run/react";
import { useState } from "react";
import type { LeaderboardEntry } from "~/lib/api";

interface LeaderboardPodiumProps {
  combinedEntries: LeaderboardEntry[];
  weeklyEntries: LeaderboardEntry[];
  initialMode?: "combined" | "weekly";
  maxRows?: number;
  showFooterLink?: boolean;
  onModeChange?: (mode: "combined" | "weekly") => void;
}

export function LeaderboardPodium({
  combinedEntries,
  weeklyEntries,
  initialMode = "combined",
  maxRows = 5,
  showFooterLink = false,
  onModeChange,
}: LeaderboardPodiumProps) {
  const [mode, setMode] = useState<"combined" | "weekly">(initialMode);

  const handleMode = (next: "combined" | "weekly") => {
    setMode(next);
    onModeChange?.(next);
  };

  const activeEntries = mode === "weekly" ? weeklyEntries : combinedEntries;
  const p1 = activeEntries[0];
  const p2 = activeEntries[1];
  const p3 = activeEntries[2];
  const listEntries = activeEntries.slice(3, 3 + maxRows);

  const pointsFor = (entry?: LeaderboardEntry) => {
    if (!entry) return 0;
    return mode === "weekly" ? entry.weekly_points : entry.total_points;
  };

  const podiumSlots = [
    {
      entry: p3,
      pos: "P3",
      height: "h-24",
      order: "order-1",
      bg: "bg-graphite-800 border-white/20",
      badge: "text-canvas-offwhite",
    },
    {
      entry: p1,
      pos: "P1",
      height: "h-36",
      order: "order-2",
      bg: "bg-lime-acid border-lime-acid text-on-accent",
      badge: "text-on-accent",
    },
    {
      entry: p2,
      pos: "P2",
      height: "h-28",
      order: "order-3",
      bg: "bg-canvas-offwhite border-canvas-offwhite text-graphite-950",
      badge: "text-graphite-950",
    },
  ];

  return (
    <div className="border border-white/10 bg-graphite-900 overflow-hidden">
      {/* COMBINED | WEEKLY TABS */}
      <div className="grid grid-cols-2 border-b border-white/10 bg-graphite-950 font-mono text-xs uppercase">
        <button
          type="button"
          onClick={() => handleMode("combined")}
          className={`py-3 font-bold tracking-wider transition-colors ${
            mode === "combined"
              ? "bg-lime-acid text-on-accent"
              : "text-canvas-silver hover:text-canvas-offwhite"
          }`}
        >
          Combined
        </button>
        <button
          type="button"
          onClick={() => handleMode("weekly")}
          className={`border-l border-white/10 py-3 font-bold tracking-wider transition-colors ${
            mode === "weekly"
              ? "bg-lime-acid text-on-accent"
              : "text-canvas-silver hover:text-canvas-offwhite"
          }`}
        >
          Weekly
        </button>
      </div>

      {/* 3D PODIUM STAGE (P3 | P1 | P2) */}
      <div className="podium-stage relative border-b border-white/10 bg-graphite-950/70 px-4 pt-10 pb-6">
        <div className="grid grid-cols-3 items-end gap-3 sm:gap-5 max-w-xl mx-auto">
          {podiumSlots.map(({ entry, pos, height, order, bg, badge }) => (
            <div key={pos} className={`${order} flex flex-col items-center`}>
              {entry ? (
                <Link
                  to={`/profile?handle=${encodeURIComponent(entry.handle)}`}
                  className="mb-2 text-center group"
                >
                  <div
                    className="mx-auto mb-1 flex h-8 w-8 items-center justify-center rounded-full border-2 font-display text-xs font-extrabold transition-transform group-hover:scale-110"
                    style={{
                      borderColor: entry.favorite_team_color || "var(--corsa-accent)",
                      backgroundColor: "rgba(17,17,18,0.9)",
                    }}
                  >
                    {entry.display_name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="font-mono text-[11px] font-bold text-canvas-offwhite truncate max-w-[100px] sm:max-w-[130px] group-hover:text-lime-acid">
                    @{entry.handle}
                  </div>
                  <div className="font-mono text-[10px] text-lime-acid font-bold">
                    {pointsFor(entry)} PTS
                  </div>
                </Link>
              ) : (
                <div className="mb-2 font-mono text-[10px] text-canvas-silver">—</div>
              )}

              <div className={`podium-block w-full border ${bg} ${height} flex flex-col items-center justify-center`}>
                <div className="podium-top absolute -top-3 left-0 right-0 h-3 border-t border-x border-white/20" />
                <span className={`font-display text-2xl sm:text-3xl font-extrabold ${badge}`}>
                  {pos}
                </span>
                {entry?.favorite_team_short && (
                  <span className={`mt-1 font-mono text-[10px] uppercase opacity-75 ${badge}`}>
                    {entry.favorite_team_short}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RANKED TABLE (NAME | POINTS) */}
      <div className="divide-y divide-white/10 font-mono text-xs">
        {listEntries.map((entry, idx) => (
          <Link
            key={entry.id}
            to={`/profile?handle=${encodeURIComponent(entry.handle)}`}
            className="flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-lime-acid font-bold w-6">
                {String(idx + 4).padStart(2, "0")}
              </span>
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: entry.favorite_team_color || "var(--corsa-accent)" }}
              />
              <span className="font-sans text-sm font-semibold text-canvas-offwhite truncate">
                {entry.display_name}
              </span>
              <span className="hidden sm:inline text-canvas-silver text-[11px]">
                @{entry.handle}
              </span>
            </div>
            <div className="border-l border-white/10 pl-4 font-display text-base font-extrabold text-lime-acid shrink-0">
              {pointsFor(entry)} <span className="font-mono text-[10px] text-canvas-silver">PTS</span>
            </div>
          </Link>
        ))}

        {activeEntries.length === 0 && (
          <div className="px-5 py-8 text-center text-canvas-silver">
            No standings data yet.
          </div>
        )}
      </div>

      {showFooterLink && (
        <div className="border-t border-white/10 bg-graphite-950 px-5 py-3 flex items-center justify-between font-mono text-xs">
          <span className="text-canvas-silver uppercase">
            {mode === "weekly" ? "Sorted by Weekly Points" : "Sorted by Combined Points"}
          </span>
          <Link to="/leaderboard" className="text-lime-acid font-bold uppercase hover:underline">
            Full Standings →
          </Link>
        </div>
      )}
    </div>
  );
}
