import type { ActionFunctionArgs, LoaderFunctionArgs, MetaFunction } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Form, useActionData, useLoaderData, useNavigation } from "@remix-run/react";
import { useEffect, useState } from "react";
import { Circuit3D } from "~/components/three/Circuit3D";
import {
  fetchJson,
  type Constructor,
  type Driver,
  type RaceWeekend,
  type WeeklyPrediction,
} from "~/lib/api";
import { requireIdentity } from "~/lib/auth.server";

export const meta: MetaFunction = () => [
  { title: "Predictions // CORSA.F1" },
];

export interface YearlyPrediction {
  id: number;
  predictor_handle: string;
  season: number;
  wdc_driver: number;
  wdc_driver_name: string;
  wcc_constructor: number;
  wcc_constructor_name: string;
  bold_call: string;
  is_hidden: boolean;
}

export async function loader({ request }: LoaderFunctionArgs) {
  const identity = await requireIdentity(request);
  const handle = identity.handle;
  try {
    const [weekends, drivers, constructors, weeklyPicks, yearlyPicks] = await Promise.all([
      fetchJson<RaceWeekend[]>("/api/weekends/"),
      fetchJson<Driver[]>("/api/drivers/"),
      fetchJson<Constructor[]>("/api/constructors/"),
      fetchJson<WeeklyPrediction[]>(`/api/predictions/weekly/?handle=${encodeURIComponent(handle)}`),
      fetchJson<YearlyPrediction[]>(
        `/api/predictions/yearly/?handle=${encodeURIComponent(handle)}&mine=1`
      ),
    ]);
    return json({
      handle,
      weekends,
      drivers,
      constructors,
      weeklyPicks,
      yearlyPick: yearlyPicks[0] || null,
      error: null,
    });
  } catch (err) {
    return json({
      handle,
      weekends: [] as RaceWeekend[],
      drivers: [] as Driver[],
      constructors: [] as Constructor[],
      weeklyPicks: [] as WeeklyPrediction[],
      yearlyPick: null as YearlyPrediction | null,
      error: err instanceof Error ? err.message : "Backend unreachable",
    });
  }
}

function parseApiError(err: unknown): string {
  if (!(err instanceof Error)) return "Submission failed";
  const raw = err.message.replace(/^API \d+:\s*/, "");
  try {
    const parsed = JSON.parse(raw) as { detail?: string | string[] };
    if (Array.isArray(parsed.detail)) return parsed.detail.join(" ");
    if (typeof parsed.detail === "string") return parsed.detail;
  } catch {
    // fall through to raw message
  }
  return err.message;
}

export async function action({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  const intent = form.get("intent");

  try {
    if (intent === "yearly") {
      await fetchJson("/api/predictions/yearly/", {
        method: "POST",
        body: JSON.stringify({
          handle: form.get("handle"),
          season: 2026,
          wdc_driver: Number(form.get("wdc_driver")),
          wcc_constructor: Number(form.get("wcc_constructor")),
          bold_call: form.get("bold_call"),
        }),
      }, request);
      return json({ ok: true, message: "Yearly championship pick sealed in the vault." });
    }

    const slotType = form.get("slot_type");
    await fetchJson("/api/predictions/weekly/", {
      method: "POST",
      body: JSON.stringify({
        handle: form.get("handle"),
        weekend: Number(form.get("weekend")),
        slot_type: slotType,
        topic: form.get("topic"),
        driver: form.get("driver") ? Number(form.get("driver")) : null,
        predicted_position:
          slotType === "OUT_OF_POCKET" || !form.get("predicted_position")
            ? null
            : Number(form.get("predicted_position")),
        predicted_text: form.get("predicted_text") || "",
        stake_level: Number(form.get("stake_level") || 1),
        quali_position: form.get("quali_position") ? Number(form.get("quali_position")) : null,
        grid_penalty_places: Number(form.get("grid_penalty_places") || 0),
      }),
    }, request);
    return json({ ok: true, message: "Weekly prediction locked in with dynamic telemetry." });
  } catch (err) {
    return json({ ok: false, message: parseApiError(err) }, { status: 400 });
  }
}

export default function PredictionsPage() {
  const { handle, weekends, drivers, constructors, weeklyPicks, yearlyPick, error } =
    useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();

  const [activeHandle, setActiveHandle] = useState(handle);
  const [selectedWeekend, setSelectedWeekend] = useState<number>(weekends[0]?.id || 0);
  const [slotType, setSlotType] = useState<"RACE_1" | "RACE_2" | "OUT_OF_POCKET">("RACE_1");
  const [topic, setTopic] = useState("POSITION");
  const [driverId, setDriverId] = useState<string>(drivers[0] ? String(drivers[0].id) : "");
  const [stakeLevel, setStakeLevel] = useState<number>(2);
  const [qualiPos, setQualiPos] = useState<string>("");
  const [penalty, setPenalty] = useState<string>("0");
  const [preview, setPreview] = useState<{
    confidence_index: number;
    band: string;
    potential_points: number;
  } | null>(null);

  useEffect(() => {
    setActiveHandle(handle);
  }, [handle]);

  useEffect(() => {
    if (weekends.length > 0 && !weekends.some((w) => w.id === selectedWeekend)) {
      setSelectedWeekend(weekends[0].id);
    }
  }, [weekends, selectedWeekend]);

  useEffect(() => {
    if (drivers.length > 0 && driverId === "") {
      setDriverId(String(drivers[0].id));
    }
  }, [drivers, driverId]);

  useEffect(() => {
    if (slotType === "OUT_OF_POCKET") {
      setTopic("LIFESTYLE");
    } else if (["TECHNICAL", "LIFESTYLE", "RANDOM_DROP"].includes(topic)) {
      setTopic("POSITION");
    }
  }, [slotType]);

  useEffect(() => {
    if (!selectedWeekend) return;
    let cancelled = false;
    fetchJson<{ confidence_index: number; band: string; potential_points: number }>(
      "/api/predictions/preview-score/",
      {
        method: "POST",
        body: JSON.stringify({
          weekend: selectedWeekend,
          driver: driverId ? Number(driverId) : null,
          stake_level: stakeLevel,
          quali_position: qualiPos ? Number(qualiPos) : null,
          grid_penalty_places: Number(penalty || 0),
          slot_type: slotType,
        }),
      }
    )
      .then((res) => {
        if (!cancelled) setPreview(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedWeekend, driverId, stakeLevel, qualiPos, penalty, slotType]);

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-8 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-lime-acid">
            RACE COCKPIT // 3 PICKS MAX PER WEEKEND
          </div>
          <h1 className="mt-2 font-display text-4xl font-extrabold uppercase sm:text-5xl">
            MAKE YOUR CALLS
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
            className="bg-white/10 px-4 py-2 font-mono text-xs uppercase hover:bg-lime-acid hover:text-graphite-950"
          >
            Switch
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
              ? "border-lime-acid bg-lime-acid/10 text-lime-acid"
              : "border-red-500/40 bg-red-500/10 text-red-300"
          }`}
        >
          {actionData.message}
        </div>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2 border border-white/10 bg-graphite-900 p-6 sm:p-8">
          <h2 className="font-display text-2xl font-extrabold uppercase">
            WEEKLY PREDICTION (2 RACE + 1 OUT-OF-POCKET)
          </h2>

          <Form method="post" className="mt-6 space-y-5">
            <input type="hidden" name="intent" value="weekly" />
            <input type="hidden" name="handle" value={activeHandle} />

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="font-mono text-xs uppercase text-canvas-silver">Race Weekend</span>
                <select
                  name="weekend"
                  value={selectedWeekend}
                  onChange={(e) => setSelectedWeekend(Number(e.target.value))}
                  className="mt-1.5 w-full border border-white/20 bg-graphite-950 px-3 py-2.5 text-sm text-canvas-offwhite focus:border-lime-acid focus:outline-none"
                >
                  {weekends.map((w) => (
                    <option key={w.id} value={w.id}>
                      R{String(w.round_number).padStart(2, "0")} · {w.name} ({w.status})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="font-mono text-xs uppercase text-canvas-silver">Prediction Slot</span>
                <select
                  name="slot_type"
                  value={slotType}
                  onChange={(e) =>
                    setSlotType(e.target.value as "RACE_1" | "RACE_2" | "OUT_OF_POCKET")
                  }
                  className="mt-1.5 w-full border border-white/20 bg-graphite-950 px-3 py-2.5 text-sm text-canvas-offwhite focus:border-lime-acid focus:outline-none"
                >
                  <option value="RACE_1">Slot 1 — Race Related</option>
                  <option value="RACE_2">Slot 2 — Race Related</option>
                  <option value="OUT_OF_POCKET">Slot 3 — Out of Pocket</option>
                </select>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="font-mono text-xs uppercase text-canvas-silver">Topic</span>
                <select
                  name="topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-1.5 w-full border border-white/20 bg-graphite-950 px-3 py-2.5 text-sm text-canvas-offwhite focus:border-lime-acid focus:outline-none"
                >
                  {slotType === "OUT_OF_POCKET" ? (
                    <>
                      <option value="LIFESTYLE">Lifestyle / Paddock</option>
                      <option value="TECHNICAL">Technical Call</option>
                      <option value="RANDOM_DROP">Random Drop</option>
                    </>
                  ) : (
                    <>
                      <option value="POSITION">Race Position</option>
                      <option value="QUALI_POSITION">Qualifying Position</option>
                      <option value="DOTD">Driver of the Day</option>
                      <option value="CRASHES">Crashes / Safety Car</option>
                      <option value="DNF_DNS">DNF / DNS</option>
                    </>
                  )}
                </select>
              </label>

              <label className="block">
                <span className="font-mono text-xs uppercase text-canvas-silver">Driver</span>
                <select
                  name="driver"
                  value={driverId}
                  onChange={(e) => setDriverId(e.target.value)}
                  className="mt-1.5 w-full border border-white/20 bg-graphite-950 px-3 py-2.5 text-sm text-canvas-offwhite focus:border-lime-acid focus:outline-none"
                >
                  <option value="">— Optional / General —</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      #{d.driver_number} {d.code} · {d.full_name} ({d.constructor_name})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="font-mono text-xs uppercase text-canvas-silver">
                  Predicted Pos (1–20)
                </span>
                <input
                  type="number"
                  name="predicted_position"
                  min={1}
                  max={20}
                  defaultValue={1}
                  disabled={slotType === "OUT_OF_POCKET"}
                  className="mt-1.5 w-full border border-white/20 bg-graphite-950 px-3 py-2.5 font-mono text-sm text-canvas-offwhite focus:border-lime-acid focus:outline-none disabled:opacity-40"
                />
              </label>

              <label className="block">
                <span className="font-mono text-xs uppercase text-canvas-silver">
                  Quali Pos (Engine)
                </span>
                <input
                  type="number"
                  name="quali_position"
                  min={1}
                  max={20}
                  value={qualiPos}
                  onChange={(e) => setQualiPos(e.target.value)}
                  placeholder="e.g. 2"
                  className="mt-1.5 w-full border border-white/20 bg-graphite-950 px-3 py-2.5 font-mono text-sm text-canvas-offwhite focus:border-lime-acid focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="font-mono text-xs uppercase text-canvas-silver">
                  Grid Penalty Places
                </span>
                <input
                  type="number"
                  name="grid_penalty_places"
                  min={0}
                  max={20}
                  value={penalty}
                  onChange={(e) => setPenalty(e.target.value)}
                  className="mt-1.5 w-full border border-white/20 bg-graphite-950 px-3 py-2.5 font-mono text-sm text-canvas-offwhite focus:border-lime-acid focus:outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="font-mono text-xs uppercase text-canvas-silver">
                Call Details / Out-of-Pocket Note
              </span>
              <input
                type="text"
                name="predicted_text"
                placeholder="e.g. Lando wins from P3 with fastest lap / Double McLaren podium"
                className="mt-1.5 w-full border border-white/20 bg-graphite-950 px-3 py-2.5 text-sm text-canvas-offwhite focus:border-lime-acid focus:outline-none"
              />
            </label>

            <div>
              <span className="font-mono text-xs uppercase text-canvas-silver">
                Stake Level (Higher Stake = Higher Reward)
              </span>
              <div className="mt-2 grid grid-cols-3 gap-3">
                {[
                  { level: 1, label: "1x STANDARD" },
                  { level: 2, label: "1.5x BOLD" },
                  { level: 3, label: "2.25x ALL-IN" },
                ].map((s) => (
                  <button
                    key={s.level}
                    type="button"
                    onClick={() => setStakeLevel(s.level)}
                    className={`border py-2.5 font-mono text-xs font-bold uppercase transition-colors ${
                      stakeLevel === s.level
                        ? "border-lime-acid bg-lime-acid text-on-accent"
                        : "border-white/20 bg-graphite-950 text-canvas-silver hover:border-white/40"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <input type="hidden" name="stake_level" value={stakeLevel} />
            </div>

            <button
              type="submit"
              disabled={navigation.state === "submitting"}
              className="w-full bg-lime-acid py-4 font-mono text-sm font-bold uppercase tracking-wider text-on-accent transition-transform hover:-translate-y-0.5 disabled:opacity-50"
            >
              {navigation.state === "submitting" ? "LOCKING IN..." : "LOCK WEEKLY PREDICTION →"}
            </button>
          </Form>
        </div>

        <div className="space-y-6">
          {(() => {
            const currentWeekend = weekends.find((w) => w.id === selectedWeekend) || weekends[0];
            return currentWeekend ? (
              <div className="border border-white/10 bg-graphite-900 p-5">
                <div className="font-mono text-xs uppercase tracking-widest text-lime-acid">
                  3D TRACK // {currentWeekend.track.short_name}
                </div>
                <Circuit3D trackName={currentWeekend.track.short_name} className="h-44 w-full" />
              </div>
            ) : null;
          })()}

          <div className="border border-lime-acid/40 bg-graphite-900 p-6">
            <div className="font-mono text-xs uppercase tracking-widest text-lime-acid">
              ANALYSIS ENGINE // LIVE PREVIEW
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <div className="font-mono text-[11px] text-canvas-silver">CONFIDENCE INDEX</div>
                <div className="font-display text-4xl font-extrabold">
                  {preview ? preview.confidence_index : "—"}
                </div>
              </div>
              <div>
                <div className="font-mono text-[11px] text-canvas-silver">POTENTIAL REWARD</div>
                <div className="font-display text-4xl font-extrabold text-lime-acid">
                  +{preview ? preview.potential_points : "—"}
                </div>
              </div>
            </div>
            <div className="mt-4 border-t border-white/10 pt-3 font-mono text-xs text-canvas-silver">
              BAND: <span className="text-canvas-offwhite font-bold">{preview?.band || "—"}</span>
            </div>
          </div>

          <div className="border border-white/10 bg-canvas-offwhite p-6 text-graphite-950">
            <div className="font-mono text-xs font-bold uppercase tracking-widest text-canvas-slate">
              YEARLY VAULT // HIDDEN PICKS
            </div>
            <h3 className="mt-1 font-display text-xl font-extrabold uppercase">
              2026 WDC & WCC
            </h3>
            {yearlyPick && (
              <div className="mt-3 border border-graphite-950/20 bg-white p-3 font-mono text-xs">
                <div className="font-bold uppercase text-graphite-950">
                  SEALED: {yearlyPick.wdc_driver_name} / {yearlyPick.wcc_constructor_name}
                </div>
                {yearlyPick.bold_call && (
                  <div className="mt-1 text-canvas-slate">"{yearlyPick.bold_call}"</div>
                )}
              </div>
            )}
            <Form method="post" className="mt-4 space-y-3">
              <input type="hidden" name="intent" value="yearly" />
              <input type="hidden" name="handle" value={activeHandle} />
              <select
                name="wdc_driver"
                defaultValue={yearlyPick?.wdc_driver}
                className="w-full border border-graphite-950/30 bg-white px-3 py-2 text-xs font-mono"
              >
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    WDC: {d.code} · {d.full_name}
                  </option>
                ))}
              </select>
              <select
                name="wcc_constructor"
                defaultValue={yearlyPick?.wcc_constructor}
                className="w-full border border-graphite-950/30 bg-white px-3 py-2 text-xs font-mono"
              >
                {constructors.map((c) => (
                  <option key={c.id} value={c.id}>
                    WCC: {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                name="bold_call"
                placeholder="Season bold call (hidden until finale)"
                className="w-full border border-graphite-950/30 bg-white px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full bg-graphite-950 py-2.5 font-mono text-xs font-bold uppercase text-lime-acid"
              >
                Seal Yearly Vault
              </button>
            </Form>
          </div>
        </div>
      </div>

      <div className="mt-12 border-t border-white/10 pt-10">
        <h2 className="font-display text-2xl font-extrabold uppercase">
          @{activeHandle} // ACTIVE PREDICTIONS
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {weeklyPicks.map((p) => (
            <div key={p.id} className="border border-white/10 bg-graphite-900 p-5">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="text-lime-acid font-bold">{p.slot_type}</span>
                <span className="text-canvas-silver">STAKE {p.stake_level}x</span>
              </div>
              <div className="mt-2 font-display text-lg font-bold uppercase">
                {p.driver_code ? `${p.driver_code} · P${p.predicted_position ?? "?"}` : p.topic}
              </div>
              {p.predicted_text && (
                <p className="mt-1 text-xs text-canvas-silver">{p.predicted_text}</p>
              )}
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-xs">
                <span>INDEX {p.confidence_index}</span>
                <span className="text-lime-acid font-bold">+{p.potential_points} PTS</span>
              </div>
            </div>
          ))}
          {weeklyPicks.length === 0 && (
            <div className="col-span-3 border border-dashed border-white/20 p-8 text-center font-mono text-xs text-canvas-silver">
              No weekly predictions locked yet for @{activeHandle}.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
