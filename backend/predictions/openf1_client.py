"""OpenF1 API client with curated 2026 F1 grid & track fallback data."""

from typing import Any
import httpx
from django.conf import settings


FALLBACK_CONSTRUCTORS = [
    {"name": "McLaren", "short_name": "MCL", "color": "#FF8000", "season_points": 666},
    {"name": "Ferrari", "short_name": "FER", "color": "#E80020", "season_points": 652},
    {"name": "Red Bull Racing", "short_name": "RBR", "color": "#3671C6", "season_points": 589},
    {"name": "Mercedes", "short_name": "MER", "color": "#27F4D2", "season_points": 468},
    {"name": "Aston Martin", "short_name": "AMR", "color": "#229971", "season_points": 94},
    {"name": "Alpine", "short_name": "ALP", "color": "#0093CC", "season_points": 65},
    {"name": "Williams", "short_name": "WIL", "color": "#64C4FF", "season_points": 78},
    {"name": "Racing Bulls", "short_name": "VCARB", "color": "#6692FF", "season_points": 54},
    {"name": "Haas", "short_name": "HAA", "color": "#E6002B", "season_points": 58},
    {"name": "Audi", "short_name": "AUD", "color": "#F50537", "season_points": 24},
    {"name": "Cadillac", "short_name": "CAD", "color": "#D4AF37", "season_points": 12},
]

FALLBACK_DRIVERS = [
    {"code": "NOR", "driver_number": 4, "full_name": "Lando Norris", "team": "McLaren", "avg_finish": 3.2, "quali_pace": 93.0},
    {"code": "PIA", "driver_number": 81, "full_name": "Oscar Piastri", "team": "McLaren", "avg_finish": 4.4, "quali_pace": 89.0},
    {"code": "LEC", "driver_number": 16, "full_name": "Charles Leclerc", "team": "Ferrari", "avg_finish": 4.1, "quali_pace": 92.0},
    {"code": "HAM", "driver_number": 44, "full_name": "Lewis Hamilton", "team": "Ferrari", "avg_finish": 5.0, "quali_pace": 87.5},
    {"code": "VER", "driver_number": 1, "full_name": "Max Verstappen", "team": "Red Bull Racing", "avg_finish": 2.9, "quali_pace": 95.0},
    {"code": "RUS", "driver_number": 63, "full_name": "George Russell", "team": "Mercedes", "avg_finish": 5.5, "quali_pace": 86.0},
    {"code": "ANT", "driver_number": 12, "full_name": "Kimi Antonelli", "team": "Mercedes", "avg_finish": 7.8, "quali_pace": 80.0},
    {"code": "ALO", "driver_number": 14, "full_name": "Fernando Alonso", "team": "Aston Martin", "avg_finish": 9.2, "quali_pace": 76.0},
    {"code": "SAI", "driver_number": 55, "full_name": "Carlos Sainz", "team": "Williams", "avg_finish": 7.4, "quali_pace": 82.0},
    {"code": "ALB", "driver_number": 23, "full_name": "Alexander Albon", "team": "Williams", "avg_finish": 10.5, "quali_pace": 72.0},
]

FALLBACK_TRACKS = [
    {
        "name": "Silverstone Circuit",
        "country": "United Kingdom",
        "circuit_key": 2,
        "short_name": "Silverstone",
        "overtaking_difficulty": 0.38,
        "dnf_rate": 0.14,
        "reward_multiplier": 1.15,
        "last_winner": "Lando Norris",
        "fastest_lap_holder": "Max Verstappen",
    },
    {
        "name": "Autodromo Nazionale Monza",
        "country": "Italy",
        "circuit_key": 39,
        "short_name": "Monza",
        "overtaking_difficulty": 0.30,
        "dnf_rate": 0.11,
        "reward_multiplier": 1.05,
        "last_winner": "Charles Leclerc",
        "fastest_lap_holder": "Lando Norris",
    },
    {
        "name": "Circuit de Monaco",
        "country": "Monaco",
        "circuit_key": 22,
        "short_name": "Monaco",
        "overtaking_difficulty": 0.92,
        "dnf_rate": 0.18,
        "reward_multiplier": 1.35,
        "last_winner": "Charles Leclerc",
        "fastest_lap_holder": "Lewis Hamilton",
    },
    {
        "name": "Suzuka International Racing Course",
        "country": "Japan",
        "circuit_key": 46,
        "short_name": "Suzuka",
        "overtaking_difficulty": 0.62,
        "dnf_rate": 0.12,
        "reward_multiplier": 1.20,
        "last_winner": "Max Verstappen",
        "fastest_lap_holder": "Kimi Antonelli",
    },
]


def fetch_openf1_drivers(session_key: str = "latest") -> tuple[list[dict[str, Any]], str]:
    """Fetch driver metadata from OpenF1 API, falling back to curated grid."""
    base_url = getattr(settings, "OPENF1_BASE_URL", "https://api.openf1.org/v1")
    try:
        response = httpx.get(
            f"{base_url}/drivers",
            params={"session_key": session_key},
            timeout=5.0,
        )
        response.raise_for_status()
        data = response.json()
        if isinstance(data, list) and len(data) > 0:
            return data, "openf1"
    except (httpx.HTTPError, ValueError):
        pass
    return FALLBACK_DRIVERS, "fallback"
