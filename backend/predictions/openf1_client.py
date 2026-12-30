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
    {"name": "Bahrain International Circuit", "country": "Bahrain", "circuit_key": 63, "short_name": "Bahrain", "overtaking_difficulty": 0.35, "dnf_rate": 0.10, "reward_multiplier": 1.05, "last_winner": "Oscar Piastri", "fastest_lap_holder": "Lando Norris"},
    {"name": "Jeddah Corniche Circuit", "country": "Saudi Arabia", "circuit_key": 149, "short_name": "Jeddah", "overtaking_difficulty": 0.52, "dnf_rate": 0.16, "reward_multiplier": 1.18, "last_winner": "Max Verstappen", "fastest_lap_holder": "Charles Leclerc"},
    {"name": "Albert Park Grand Prix Circuit", "country": "Australia", "circuit_key": 10, "short_name": "Melbourne", "overtaking_difficulty": 0.55, "dnf_rate": 0.17, "reward_multiplier": 1.20, "last_winner": "Lando Norris", "fastest_lap_holder": "Lando Norris"},
    {"name": "Suzuka International Racing Course", "country": "Japan", "circuit_key": 46, "short_name": "Suzuka", "overtaking_difficulty": 0.62, "dnf_rate": 0.12, "reward_multiplier": 1.20, "last_winner": "Max Verstappen", "fastest_lap_holder": "Kimi Antonelli"},
    {"name": "Shanghai International Circuit", "country": "China", "circuit_key": 49, "short_name": "Shanghai", "overtaking_difficulty": 0.42, "dnf_rate": 0.11, "reward_multiplier": 1.10, "last_winner": "Oscar Piastri", "fastest_lap_holder": "Lewis Hamilton"},
    {"name": "Miami International Autodrome", "country": "USA", "circuit_key": 151, "short_name": "Miami", "overtaking_difficulty": 0.48, "dnf_rate": 0.13, "reward_multiplier": 1.12, "last_winner": "Lando Norris", "fastest_lap_holder": "Oscar Piastri"},
    {"name": "Circuit Gilles Villeneuve", "country": "Canada", "circuit_key": 23, "short_name": "Montreal", "overtaking_difficulty": 0.44, "dnf_rate": 0.18, "reward_multiplier": 1.22, "last_winner": "George Russell", "fastest_lap_holder": "Max Verstappen"},
    {"name": "Circuit de Monaco", "country": "Monaco", "circuit_key": 22, "short_name": "Monaco", "overtaking_difficulty": 0.92, "dnf_rate": 0.18, "reward_multiplier": 1.35, "last_winner": "Charles Leclerc", "fastest_lap_holder": "Lewis Hamilton"},
    {"name": "Algarve International Circuit", "country": "Portugal", "circuit_key": 146, "short_name": "Portimao", "overtaking_difficulty": 0.46, "dnf_rate": 0.12, "reward_multiplier": 1.15, "last_winner": "Lewis Hamilton", "fastest_lap_holder": "Valtteri Bottas"},
    {"name": "Silverstone Circuit", "country": "United Kingdom", "circuit_key": 2, "short_name": "Silverstone", "overtaking_difficulty": 0.38, "dnf_rate": 0.14, "reward_multiplier": 1.15, "last_winner": "Lando Norris", "fastest_lap_holder": "Max Verstappen"},
    {"name": "Red Bull Ring", "country": "Austria", "circuit_key": 19, "short_name": "Spielberg", "overtaking_difficulty": 0.34, "dnf_rate": 0.13, "reward_multiplier": 1.08, "last_winner": "George Russell", "fastest_lap_holder": "Carlos Sainz"},
    {"name": "Circuit de Spa-Francorchamps", "country": "Belgium", "circuit_key": 7, "short_name": "Spa", "overtaking_difficulty": 0.32, "dnf_rate": 0.15, "reward_multiplier": 1.16, "last_winner": "Lewis Hamilton", "fastest_lap_holder": "Oscar Piastri"},
    {"name": "Hungaroring", "country": "Hungary", "circuit_key": 4, "short_name": "Budapest", "overtaking_difficulty": 0.76, "dnf_rate": 0.10, "reward_multiplier": 1.22, "last_winner": "Oscar Piastri", "fastest_lap_holder": "George Russell"},
    {"name": "Autodromo Nazionale Monza", "country": "Italy", "circuit_key": 39, "short_name": "Monza", "overtaking_difficulty": 0.30, "dnf_rate": 0.11, "reward_multiplier": 1.05, "last_winner": "Charles Leclerc", "fastest_lap_holder": "Lando Norris"},
    {"name": "Madrid Street Circuit", "country": "Spain", "circuit_key": 201, "short_name": "Madrid", "overtaking_difficulty": 0.68, "dnf_rate": 0.16, "reward_multiplier": 1.28, "last_winner": "Inaugural 2027", "fastest_lap_holder": "TBD"},
    {"name": "Baku City Circuit", "country": "Azerbaijan", "circuit_key": 144, "short_name": "Baku", "overtaking_difficulty": 0.45, "dnf_rate": 0.21, "reward_multiplier": 1.30, "last_winner": "Oscar Piastri", "fastest_lap_holder": "Lando Norris"},
    {"name": "Istanbul Park", "country": "Turkey", "circuit_key": 131, "short_name": "Istanbul", "overtaking_difficulty": 0.40, "dnf_rate": 0.12, "reward_multiplier": 1.18, "last_winner": "Valtteri Bottas", "fastest_lap_holder": "Valtteri Bottas"},
    {"name": "Marina Bay Street Circuit", "country": "Singapore", "circuit_key": 61, "short_name": "Singapore", "overtaking_difficulty": 0.84, "dnf_rate": 0.14, "reward_multiplier": 1.26, "last_winner": "Lando Norris", "fastest_lap_holder": "Daniel Ricciardo"},
    {"name": "Circuit of the Americas", "country": "USA", "circuit_key": 9, "short_name": "Austin", "overtaking_difficulty": 0.41, "dnf_rate": 0.13, "reward_multiplier": 1.12, "last_winner": "Charles Leclerc", "fastest_lap_holder": "Max Verstappen"},
    {"name": "Autodromo Hermanos Rodriguez", "country": "Mexico", "circuit_key": 65, "short_name": "Mexico City", "overtaking_difficulty": 0.58, "dnf_rate": 0.14, "reward_multiplier": 1.15, "last_winner": "Carlos Sainz", "fastest_lap_holder": "Charles Leclerc"},
    {"name": "Interlagos Circuit", "country": "Brazil", "circuit_key": 14, "short_name": "Sao Paulo", "overtaking_difficulty": 0.36, "dnf_rate": 0.19, "reward_multiplier": 1.25, "last_winner": "Max Verstappen", "fastest_lap_holder": "Max Verstappen"},
    {"name": "Las Vegas Strip Circuit", "country": "USA", "circuit_key": 152, "short_name": "Las Vegas", "overtaking_difficulty": 0.33, "dnf_rate": 0.15, "reward_multiplier": 1.18, "last_winner": "George Russell", "fastest_lap_holder": "Lando Norris"},
    {"name": "Lusail International Circuit", "country": "Qatar", "circuit_key": 150, "short_name": "Lusail", "overtaking_difficulty": 0.54, "dnf_rate": 0.12, "reward_multiplier": 1.14, "last_winner": "Max Verstappen", "fastest_lap_holder": "Lando Norris"},
    {"name": "Yas Marina Circuit", "country": "UAE", "circuit_key": 70, "short_name": "Abu Dhabi", "overtaking_difficulty": 0.50, "dnf_rate": 0.10, "reward_multiplier": 1.10, "last_winner": "Lando Norris", "fastest_lap_holder": "Kevin Magnussen"},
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
