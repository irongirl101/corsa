import type { ActionFunctionArgs, LoaderFunctionArgs, MetaFunction } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Form, Link, useActionData, useFetcher, useLoaderData, useNavigation } from "@remix-run/react";
import { useEffect, useState } from "react";
import { TiltCard } from "~/components/TiltCard";
import {
  fetchJson,
  type Constructor,
  type Driver,
  type ProfileData,
} from "~/lib/api";
import {
  applyTeamThemeToRoot,
  DEFAULT_TEAM_THEME,
  resolveTeamTheme,
  TEAM_THEMES,
  THEME_STORAGE_KEY,
} from "~/lib/teamThemes";

export const meta: MetaFunction = () => [
  { title: "Your Profile // CORSA.F1" },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const handle = url.searchParams.get("handle") || "lando_fan_04";
  try {
    const [profileData, constructors, drivers] = await Promise.all([
      fetchJson<ProfileData>(`/api/profile/${encodeURIComponent(handle)}/`),
      fetchJson<Constructor[]>("/api/constructors/"),
      fetchJson<Driver[]>("/api/drivers/"),
    ]);
    return json({ handle, profileData, constructors, drivers, error: null });
  } catch (err) {
    return json({
      handle,
      profileData: null as ProfileData | null,
      constructors: [] as Constructor[],
      drivers: [] as Driver[],
      error: err instanceof Error ? err.message : "Backend unreachable",
    });
  }
}

export async function action({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  const intent = String(form.get("intent") || "profile");
  const handle = String(form.get("handle") || "lando_fan_04");
  const favoriteTeamRaw = form.get("favorite_team");
  const favoriteDriverRaw = form.get("favorite_driver");

  try {
    const payload =
      intent === "theme"
        ? {
            favorite_team: favoriteTeamRaw ? Number(favoriteTeamRaw) : null,
          }
        : {
            display_name: String(form.get("display_name") || "").trim(),
            bio: String(form.get("bio") || "").trim(),
            favorite_team: favoriteTeamRaw ? Number(favoriteTeamRaw) : null,
            favorite_driver: favoriteDriverRaw ? Number(favoriteDriverRaw) : null,
          };

    const updated = await fetchJson<ProfileData>(`/api/profile/${encodeURIComponent(handle)}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return json({
      ok: true,
      message:
        intent === "theme"
          ? `Theme saved: ${updated.profile.favorite_team_name || "Corsa Default"}.`
          : "Profile updated and team theme applied across Corsa.",
      teamName: updated.profile.favorite_team_name,
    });
  } catch (err) {
    return json(
      {
        ok: false,
        message: err instanceof Error ? err.message : "Could not update profile",
        teamName: null,
      },
      { status: 400 }
    );
  }
}

export default function ProfilePage() {
  const { handle, profileData, constructors, drivers, error } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const themeFetcher = useFetcher();
  const navigation = useNavigation();

  const [activeHandle, setActiveHandle] = useState(handle);
  const [selectedTeamId, setSelectedTeamId] = useState<string>(
    profileData?.profile.favorite_team ? String(profileData.profile.favorite_team) : ""
  );
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setActiveHandle(handle);
  }, [handle]);

  useEffect(() => {
    setSelectedTeamId(
      profileData?.profile.favorite_team ? String(profileData.profile.favorite_team) : ""
    );
    if (!profileData) return;
    const theme = resolveTeamTheme(profileData.profile.favorite_team_name);
    applyTeamThemeToRoot(theme);
    window.localStorage.setItem(THEME_STORAGE_KEY, theme.key);
    window.dispatchEvent(new Event("corsa-theme-change"));
  }, [profileData]);

  useEffect(() => {
    if (actionData?.ok) {
      setIsEditing(false);
    }
  }, [actionData]);

  const applyInstantTheme = (teamName: string, persist = false) => {
    const theme = resolveTeamTheme(teamName);
    applyTeamThemeToRoot(theme);
    window.localStorage.setItem(THEME_STORAGE_KEY, theme.key);
    window.dispatchEvent(new Event("corsa-theme-change"));
    const match = constructors.find((c) => c.name.toLowerCase() === teamName.toLowerCase());
    if (match) {
      setSelectedTeamId(String(match.id));
      if (persist) {
        themeFetcher.submit(
          { intent: "theme", handle: activeHandle, favorite_team: String(match.id) },
          { method: "post" }
        );
      }
    }
  };

  const resetDefaultTheme = (persist = false) => {
    applyTeamThemeToRoot(DEFAULT_TEAM_THEME);
    window.localStorage.setItem(THEME_STORAGE_KEY, DEFAULT_TEAM_THEME.key);
    window.dispatchEvent(new Event("corsa-theme-change"));
    setSelectedTeamId("");
    if (persist) {
      themeFetcher.submit(
        { intent: "theme", handle: activeHandle, favorite_team: "" },
        { method: "post" }
      );
    }
  };

  const profile = profileData?.profile;
  const stats = profileData?.stats;
  const leaderboards = profileData?.leaderboards || [];
  const initials = (profile?.display_name || activeHandle).slice(0, 2).toUpperCase();

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      {/* HEADER + HANDLE SWITCHER */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-8 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-lime-acid">
            YOUR PROFILE // 11 TEAM THEMES
          </div>
          <h1 className="mt-2 font-display text-4xl font-extrabold uppercase sm:text-5xl">
            YOUR PROFILE
          </h1>
        </div>

        <Form method="get" className="flex items-center gap-2">
          <input
            type="text"
            name="handle"
            value={activeHandle}
            onChange={(e) => setActiveHandle(e.target.value)}
            placeholder="predictor handle"
            className="border border-white/20 bg-graphite-900 px-3 py-2 font-mono text-xs text-canvas-offwhite focus:border-lime-acid focus:outline-none"
          />
          <button
            type="submit"
            className="bg-lime-acid px-4 py-2 font-mono text-xs font-bold uppercase text-on-accent"
          >
            Load
          </button>
        </Form>
      </div>

      {error && (
        <div className="mt-6 border border-red-500/40 bg-red-500/10 p-4 font-mono text-xs text-red-300">
          {error}
        </div>
      )}

      {actionData && (
        <div
          className={`mt-6 border p-4 font-mono text-xs ${
            actionData.ok
              ? "border-team-border bg-team-soft text-lime-acid"
              : "border-red-500/40 bg-red-500/10 text-red-300"
          }`}
        >
          {actionData.message}
        </div>
      )}

      {/* 2×2 WIREFRAME LAYOUT */}
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {/* TOP-LEFT: AVATAR PEDESTAL (3D ORBIT) */}
        <TiltCard maxTilt={6} className="border border-team-border bg-team-surface p-8 flex flex-col items-center justify-center text-center min-h-[280px]">
          <div className="relative flex h-32 w-32 items-center justify-center float-slow">
            <div className="aero-ring" />
            <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-lime-acid bg-graphite-950 font-display text-4xl font-extrabold text-lime-acid shadow-2xl">
              {initials}
            </div>
          </div>

          <h2 className="mt-6 font-display text-3xl font-extrabold uppercase">
            {profile?.display_name || activeHandle}
          </h2>
          <p className="font-mono text-xs text-canvas-silver">@{profile?.handle || activeHandle}</p>

          <div className="mt-4 flex flex-wrap justify-center gap-2 font-mono text-[11px] uppercase">
            <span className="bg-lime-acid px-3 py-1 font-bold text-on-accent">
              {profile?.favorite_team_name || "Corsa Default"}
            </span>
            {profile?.favorite_driver_code && (
              <span className="border border-white/20 bg-graphite-950 px-3 py-1">
                {profile.favorite_driver_code}
              </span>
            )}
          </div>
        </TiltCard>

        {/* TOP-RIGHT: STATS */}
        <TiltCard maxTilt={5} className="border border-white/10 bg-graphite-900 p-8 flex flex-col justify-between min-h-[280px]">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-lime-acid">
              STATS
            </div>
            <div className="mt-5 grid grid-cols-3 gap-4">
              <div className="border border-white/10 bg-graphite-950 p-4">
                <div className="font-mono text-[10px] text-canvas-silver">RANK</div>
                <div className="mt-1 font-display text-3xl font-extrabold text-lime-acid">
                  P{stats?.global_rank ?? "—"}
                </div>
              </div>
              <div className="border border-white/10 bg-graphite-950 p-4">
                <div className="font-mono text-[10px] text-canvas-silver">TOTAL PTS</div>
                <div className="mt-1 font-display text-3xl font-extrabold">
                  {stats?.total_points ?? 0}
                </div>
              </div>
              <div className="border border-white/10 bg-graphite-950 p-4">
                <div className="font-mono text-[10px] text-canvas-silver">STREAK</div>
                <div className="mt-1 font-display text-3xl font-extrabold text-lime-acid">
                  {stats?.streak ?? 0}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-white/10 pt-5 font-mono text-xs">
            <div>
              <div className="text-[10px] text-canvas-silver">WEEKLY</div>
              <div className="font-bold">{stats?.weekly_points ?? 0} PTS</div>
            </div>
            <div>
              <div className="text-[10px] text-canvas-silver">YEARLY</div>
              <div className="font-bold">{stats?.yearly_points ?? 0} PTS</div>
            </div>
            <div>
              <div className="text-[10px] text-canvas-silver">HIT RATE</div>
              <div className="font-bold text-lime-acid">{stats?.hit_rate ?? 0}%</div>
            </div>
            <div>
              <div className="text-[10px] text-canvas-silver">PICKS</div>
              <div className="font-bold">{stats?.predictions_count ?? 0}</div>
            </div>
          </div>
        </TiltCard>

        {/* BOTTOM-LEFT: DETAILS (EDITABLE) */}
        <div className="border border-white/10 bg-graphite-900 p-8">
          <div className="flex items-center justify-between">
            <div className="font-mono text-xs uppercase tracking-widest text-lime-acid">
              DETAILS
            </div>
            <button
              type="button"
              onClick={() => setIsEditing((v) => !v)}
              className="border border-white/20 px-3 py-1 font-mono text-[11px] uppercase hover:border-lime-acid hover:text-lime-acid"
            >
              {isEditing ? "Cancel" : "Edit Profile"}
            </button>
          </div>

          {!isEditing ? (
            <div className="mt-5 space-y-4 font-mono text-xs">
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-canvas-silver">DISPLAY NAME</span>
                <span className="font-sans text-sm font-bold text-canvas-offwhite">
                  {profile?.display_name || activeHandle}
                </span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-canvas-silver">HANDLE</span>
                <span>@{profile?.handle || activeHandle}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-canvas-silver">FAVORITE TEAM</span>
                <span className="text-lime-acid font-bold">
                  {profile?.favorite_team_name || "Corsa Default"}
                </span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-canvas-silver">FAVORITE DRIVER</span>
                <span>
                  {profile?.favorite_driver_name
                    ? `${profile.favorite_driver_code} · ${profile.favorite_driver_name}`
                    : "None selected"}
                </span>
              </div>
              <div>
                <span className="text-canvas-silver block mb-1">BIO</span>
                <p className="font-sans text-sm text-canvas-offwhite/90 leading-relaxed">
                  {profile?.bio || "No bio yet. Click Edit Profile to personalize your paddock card."}
                </p>
              </div>
            </div>
          ) : (
            <Form method="post" className="mt-5 space-y-4">
              <input type="hidden" name="handle" value={activeHandle} />
              <label className="block">
                <span className="font-mono text-[11px] uppercase text-canvas-silver">
                  Display Name
                </span>
                <input
                  type="text"
                  name="display_name"
                  defaultValue={profile?.display_name || activeHandle}
                  className="mt-1 w-full border border-white/20 bg-graphite-950 px-3 py-2 text-sm text-canvas-offwhite focus:border-lime-acid focus:outline-none"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="font-mono text-[11px] uppercase text-canvas-silver">
                    Favorite Team (Theme)
                  </span>
                  <select
                    name="favorite_team"
                    value={selectedTeamId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedTeamId(val);
                      const chosen = constructors.find((c) => String(c.id) === val);
                      if (chosen) applyInstantTheme(chosen.name);
                      else resetDefaultTheme();
                    }}
                    className="mt-1 w-full border border-white/20 bg-graphite-950 px-3 py-2 text-sm text-canvas-offwhite focus:border-lime-acid focus:outline-none"
                  >
                    <option value="">Corsa Default (Electric Lime)</option>
                    {constructors.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.short_name})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] uppercase text-canvas-silver">
                    Favorite Driver
                  </span>
                  <select
                    name="favorite_driver"
                    defaultValue={profile?.favorite_driver || ""}
                    className="mt-1 w-full border border-white/20 bg-graphite-950 px-3 py-2 text-sm text-canvas-offwhite focus:border-lime-acid focus:outline-none"
                  >
                    <option value="">— None —</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        #{d.driver_number} {d.code} · {d.full_name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="font-mono text-[11px] uppercase text-canvas-silver">Bio</span>
                <textarea
                  name="bio"
                  rows={3}
                  defaultValue={profile?.bio || ""}
                  className="mt-1 w-full border border-white/20 bg-graphite-950 px-3 py-2 text-sm text-canvas-offwhite focus:border-lime-acid focus:outline-none"
                />
              </label>

              <button
                type="submit"
                disabled={navigation.state === "submitting"}
                className="w-full bg-lime-acid py-3 font-mono text-xs font-bold uppercase text-on-accent"
              >
                {navigation.state === "submitting" ? "Saving..." : "Save Profile & Apply Theme"}
              </button>
            </Form>
          )}
        </div>

        {/* BOTTOM-RIGHT: LEADERBOARDS */}
        <div className="border border-white/10 bg-graphite-900 p-8 flex flex-col justify-between">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-lime-acid">
              LEADERBOARDS
            </div>
            <div className="mt-5 space-y-3">
              {leaderboards.map((lb) => (
                <Link
                  key={lb.id}
                  to={`/leaderboard?group=${encodeURIComponent(lb.slug)}`}
                  className="flex items-center justify-between border border-white/10 bg-graphite-950 px-5 py-4 hover:border-lime-acid transition-colors"
                >
                  <div>
                    <div className="font-display text-lg font-bold uppercase">{lb.name}</div>
                    <div className="font-mono text-[11px] text-canvas-silver">
                      {lb.member_count} members
                    </div>
                  </div>
                  <div className="font-display text-2xl font-extrabold text-lime-acid">
                    P{lb.rank ?? "—"}
                  </div>
                </Link>
              ))}
              {leaderboards.length === 0 && (
                <div className="border border-dashed border-white/20 p-6 text-center font-mono text-xs text-canvas-silver">
                  Not in any leaderboards yet.
                </div>
              )}
            </div>
          </div>

          <Link
            to="/leaderboard"
            className="mt-6 inline-block font-mono text-xs font-bold uppercase text-lime-acid hover:underline"
          >
            Browse All Standings →
          </Link>
        </div>
      </div>

      {/* 11 PRELOADED TEAM THEMES PICKER */}
      <div className="mt-10 border border-white/10 bg-graphite-900 p-8">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-lime-acid">
              PRELOADED LIVERY THEMES // INSTANT APP-WIDE PREVIEW
            </div>
            <h3 className="mt-1 font-display text-2xl font-extrabold uppercase">
              PICK YOUR 2026 TEAM THEME (11)
            </h3>
          </div>
          <button
            type="button"
            onClick={() => resetDefaultTheme(true)}
            className="font-mono text-xs uppercase text-canvas-silver hover:text-lime-acid"
          >
            Reset to Corsa Lime
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {TEAM_THEMES.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => applyInstantTheme(t.name, true)}
              className="group border border-white/10 bg-graphite-950 p-3 text-left transition-transform hover:-translate-y-1"
              style={{ borderColor: t.borderTint }}
            >
              <div
                className="h-3 w-full mb-2.5"
                style={{
                  background: `linear-gradient(90deg, ${t.accent} 70%, ${t.secondary} 100%)`,
                }}
              />
              <div className="font-mono text-xs font-bold uppercase text-canvas-offwhite group-hover:text-white">
                {t.name}
              </div>
              <div className="font-mono text-[10px] text-canvas-silver">{t.label}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
