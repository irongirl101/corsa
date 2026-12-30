export function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return process.env.INTERNAL_API_BASE_URL || "http://127.0.0.1:8000";
  }
  return (
    (import.meta as unknown as { env?: { VITE_API_BASE_URL?: string } }).env
      ?.VITE_API_BASE_URL || "http://127.0.0.1:8000"
  );
}

export interface Track {
  id: number;
  name: string;
  country: string;
  short_name: string;
  overtaking_difficulty: number;
  dnf_rate: number;
  reward_multiplier: number;
  last_winner: string;
  fastest_lap_holder: string;
}

export interface RewardBand {
  range: [number, number];
  base_points: number;
  label: string;
}

export interface RaceWeekend {
  id: number;
  season: number;
  round_number: number;
  name: string;
  track: Track;
  fp1_end_at: string;
  race_start_at: string;
  status: string;
  dynamic_reward_pool: Record<string, RewardBand>;
}

export interface Driver {
  id: number;
  code: string;
  driver_number: number;
  full_name: string;
  constructor: number;
  constructor_name: string;
  constructor_color: string;
  historical_avg_finish: number;
  quali_pace_index: number;
}

export interface Constructor {
  id: number;
  name: string;
  short_name: string;
  color: string;
  season_points: number;
}

export interface WeeklyPrediction {
  id: number;
  predictor_handle: string;
  weekend: number;
  weekend_name: string;
  slot_type: "RACE_1" | "RACE_2" | "OUT_OF_POCKET";
  topic: string;
  driver: number | null;
  driver_code: string | null;
  driver_name: string | null;
  predicted_position: number | null;
  predicted_text: string;
  stake_level: number;
  confidence_index: number;
  potential_points: number;
  awarded_points: number;
  is_correct: boolean | null;
}

export interface LeaderboardEntry {
  id: number;
  rank: number;
  display_name: string;
  handle: string;
  favorite_driver_code: string | null;
  favorite_team_name: string | null;
  favorite_team_short: string | null;
  favorite_team_color: string | null;
  weekly_points: number;
  yearly_points: number;
  total_points: number;
  display_points: number;
  streak: number;
  predictions_count: number;
}

export interface LeaderboardGroup {
  id: number;
  name: string;
  slug: string;
  description: string;
  is_global: boolean;
  member_count: number;
  rank?: number;
}

export interface HelmetConfig {
  baseColor?: string;
  visorColor?: string;
  highlightColor?: string;
  stickers?: string[];
  stickerPositions?: Record<
    string,
    {
      position: [number, number, number];
      normal: [number, number, number];
    }
  >;
  driverName?: string;
  driverNumber?: string;
  fontStyle?: "display" | "mono" | "sans" | "serif" | "condensed";
  driverTextColor?: string;
  driverTextStyle?: "plain" | "outline" | "badge";
}

export interface AuthStatus {
  authenticated: boolean;
  user?: {
    id: number;
    email: string;
    display_name: string;
    handle: string;
    avatar_url: string;
  };
}

export interface OAuthProviders {
  google: boolean;
  discord: boolean;
}

export interface ProfileData {
  profile: {
    id: number;
    display_name: string;
    handle: string;
    bio: string;
    avatar_url: string;
    favorite_team: number | null;
    favorite_team_name: string | null;
    favorite_team_short: string | null;
    favorite_team_color: string | null;
    favorite_driver: number | null;
    favorite_driver_code: string | null;
    favorite_driver_name: string | null;
    helmet_config?: HelmetConfig;
    weekly_points: number;
    yearly_points: number;
    total_points: number;
    streak: number;
  };
  stats: {
    global_rank: number;
    total_points: number;
    weekly_points: number;
    yearly_points: number;
    streak: number;
    predictions_count: number;
    scored_count: number;
    hits_count: number;
    hit_rate: number;
  };
  leaderboards: LeaderboardGroup[];
  recent_predictions: WeeklyPrediction[];
}

export async function fetchJson<T>(
  path: string,
  init?: RequestInit,
  request?: Request
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const incomingCookie = typeof window === "undefined" ? request?.headers.get("cookie") || "" : "";
  if (incomingCookie && !headers.has("Cookie")) headers.set("Cookie", incomingCookie);

  const cookieHeader =
    typeof window === "undefined" ? incomingCookie : document.cookie;
  const csrfToken = cookieHeader
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith("csrftoken="))
    ?.slice("csrftoken=".length);
  const method = (init?.method || "GET").toUpperCase();
  if (csrfToken && !["GET", "HEAD", "OPTIONS", "TRACE"].includes(method)) {
    headers.set("X-CSRFToken", csrfToken);
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    credentials: "include",
    headers,
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API ${res.status}: ${errText}`);
  }
  return res.json() as Promise<T>;
}

