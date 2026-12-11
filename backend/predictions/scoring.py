"""Analysis & dynamic reward scoring engine for Corsa.

Implements the README prediction pipeline:
1. Combines historical driver performance at a track, qualifying pace/position,
   and grid penalties using weighted attributes to output a 0..100 index.
2. Maps that index into pre-weekend dynamic reward bands scaled by stake level
   and track reward multiplier.
3. Scores weekly predictions against actual race results.
"""

from dataclasses import dataclass
from typing import Any


WEIGHTS = {
    "historical_finish": 0.40,
    "quali_pace": 0.35,
    "track_chaos": 0.15,
    "penalty_factor": 0.10,
}


@dataclass(frozen=True)
class AnalysisResult:
    index_score: float
    band: str
    potential_points: int


def compute_dynamic_reward_bands(
    overtaking_difficulty: float,
    dnf_rate: float,
    reward_multiplier: float,
) -> dict[str, dict[str, Any]]:
    """Pre-compute dynamic point bands for a race weekend before FP1."""
    chaos_bonus = round((overtaking_difficulty * 15) + (dnf_rate * 40))
    return {
        "FAVORITE": {
            "range": [70, 100],
            "base_points": round((20 + chaos_bonus * 0.4) * reward_multiplier),
            "label": "High Probability / Low Variance",
        },
        "CONTENDER": {
            "range": [45, 69.99],
            "base_points": round((40 + chaos_bonus * 0.7) * reward_multiplier),
            "label": "Midfield / Podium Swing",
        },
        "UNDERDOG": {
            "range": [0, 44.99],
            "base_points": round((75 + chaos_bonus) * reward_multiplier),
            "label": "High Stake / Out-of-Pocket",
        },
    }


def calculate_driver_weekend_index(
    historical_avg_finish: float,
    quali_pace_index: float,
    overtaking_difficulty: float,
    dnf_rate: float,
    quali_position: int | None = None,
    grid_penalty_places: int = 0,
) -> float:
    """Compute a 0..100 performance likelihood index from weighted attributes."""
    # Convert avg finish (1..20) to 0..100 score (P1 -> 100, P20 -> 5)
    hist_score = max(5.0, min(100.0, (21.0 - historical_avg_finish) * 5.0))

    # If actual quali position is provided, blend it with baseline quali pace index
    if quali_position is not None:
        quali_score = max(5.0, min(100.0, (21.0 - quali_position) * 5.0))
        effective_quali = 0.65 * quali_score + 0.35 * quali_pace_index
    else:
        effective_quali = quali_pace_index

    # Higher overtaking difficulty + DNF rate reduces predictability
    stability_score = max(0.0, 100.0 - (overtaking_difficulty * 45.0 + dnf_rate * 120.0))

    # Grid penalties reduce expected index
    penalty_score = max(0.0, 100.0 - (grid_penalty_places * 8.0))

    weighted = (
        WEIGHTS["historical_finish"] * hist_score
        + WEIGHTS["quali_pace"] * effective_quali
        + WEIGHTS["track_chaos"] * stability_score
        + WEIGHTS["penalty_factor"] * penalty_score
    )
    return round(max(0.0, min(100.0, weighted)), 2)


def evaluate_potential_points(
    index_score: float,
    stake_level: int,
    reward_bands: dict[str, dict[str, Any]],
    is_out_of_pocket: bool = False,
) -> AnalysisResult:
    """Determine band and potential points based on index, stake, and slot type."""
    if is_out_of_pocket:
        band_name = "UNDERDOG"
    elif index_score >= 70.0:
        band_name = "FAVORITE"
    elif index_score >= 45.0:
        band_name = "CONTENDER"
    else:
        band_name = "UNDERDOG"

    base_pts = reward_bands.get(band_name, {}).get("base_points", 30)
    stake_multiplier = {1: 1.0, 2: 1.5, 3: 2.25}.get(stake_level, 1.0)
    potential = int(round(base_pts * stake_multiplier))
    return AnalysisResult(
        index_score=index_score,
        band=band_name,
        potential_points=potential,
    )


def score_prediction_against_result(
    predicted_position: int | None,
    actual_position: int | None,
    potential_points: int,
    exact_match_bonus: float = 1.25,
) -> tuple[bool, int]:
    """Score a positional prediction: exact match gets bonus, ±1 gets partial."""
    if predicted_position is None or actual_position is None:
        return False, 0
    diff = abs(predicted_position - actual_position)
    if diff == 0:
        return True, int(round(potential_points * exact_match_bonus))
    if diff == 1:
        return True, int(round(potential_points * 0.5))
    return False, 0
