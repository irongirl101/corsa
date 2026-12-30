from datetime import datetime, timedelta, timezone as dt_timezone
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from predictions.models import (
    Constructor,
    Driver,
    LeaderboardGroup,
    PredictorProfile,
    RaceWeekend,
    Track,
    WeeklyPrediction,
    YearlyPrediction,
)
from predictions.openf1_client import (
    FALLBACK_CONSTRUCTORS,
    FALLBACK_DRIVERS,
    FALLBACK_TRACKS,
)
from predictions.scoring import (
    calculate_driver_weekend_index,
    compute_dynamic_reward_bands,
    evaluate_potential_points,
)

User = get_user_model()


class Command(BaseCommand):
    help = "Seed Corsa with 2026 F1 grid, tracks, race weekends, and community leaderboard."

    def handle(self, *args, **options):
        constructors_by_name = {}
        for c in FALLBACK_CONSTRUCTORS:
            obj, _ = Constructor.objects.update_or_create(
                name=c["name"],
                defaults={
                    "short_name": c["short_name"],
                    "color": c["color"],
                    "season_points": c["season_points"],
                },
            )
            constructors_by_name[c["name"]] = obj

        drivers_by_code = {}
        for d in FALLBACK_DRIVERS:
            obj, _ = Driver.objects.update_or_create(
                code=d["code"],
                defaults={
                    "driver_number": d["driver_number"],
                    "full_name": d["full_name"],
                    "constructor": constructors_by_name[d["team"]],
                    "historical_avg_finish": d["avg_finish"],
                    "quali_pace_index": d["quali_pace"],
                    "is_active": True,
                },
            )
            drivers_by_code[d["code"]] = obj

        tracks_by_short = {}
        for t in FALLBACK_TRACKS:
            obj, _ = Track.objects.update_or_create(
                name=t["name"],
                defaults={
                    "country": t["country"],
                    "circuit_key": t["circuit_key"],
                    "short_name": t["short_name"],
                    "overtaking_difficulty": t["overtaking_difficulty"],
                    "dnf_rate": t["dnf_rate"],
                    "reward_multiplier": t["reward_multiplier"],
                    "last_winner": t["last_winner"],
                    "fastest_lap_holder": t["fastest_lap_holder"],
                },
            )
            tracks_by_short[t["short_name"]] = obj

        # Clear legacy 2026 sample rounds if present and seed the full 24-race 2027 calendar
        RaceWeekend.objects.filter(season=2026).delete()

        weekends_spec_2027 = [
            (1, "Bahrain Grand Prix", "Bahrain", "2027-03-12T12:30:00", "2027-03-14T15:00:00", RaceWeekend.Status.OPEN),
            (2, "Saudi Arabian Grand Prix", "Jeddah", "2027-03-19T14:30:00", "2027-03-21T17:00:00", RaceWeekend.Status.UPCOMING),
            (3, "Australian Grand Prix", "Melbourne", "2027-04-02T03:00:00", "2027-04-04T05:00:00", RaceWeekend.Status.UPCOMING),
            (4, "Japanese Grand Prix", "Suzuka", "2027-04-09T03:30:00", "2027-04-11T05:00:00", RaceWeekend.Status.UPCOMING),
            (5, "Chinese Grand Prix", "Shanghai", "2027-04-16T04:30:00", "2027-04-18T07:00:00", RaceWeekend.Status.UPCOMING),
            (6, "Miami Grand Prix", "Miami", "2027-04-30T17:30:00", "2027-05-02T20:00:00", RaceWeekend.Status.UPCOMING),
            (7, "Canadian Grand Prix", "Montreal", "2027-05-21T17:30:00", "2027-05-23T18:00:00", RaceWeekend.Status.UPCOMING),
            (8, "Monaco Grand Prix", "Monaco", "2027-06-04T12:30:00", "2027-06-06T13:00:00", RaceWeekend.Status.UPCOMING),
            (9, "Portuguese Grand Prix", "Portimao", "2027-06-18T13:30:00", "2027-06-20T14:00:00", RaceWeekend.Status.UPCOMING),
            (10, "British Grand Prix", "Silverstone", "2027-07-02T12:30:00", "2027-07-04T14:00:00", RaceWeekend.Status.UPCOMING),
            (11, "Austrian Grand Prix", "Spielberg", "2027-07-09T12:30:00", "2027-07-11T13:00:00", RaceWeekend.Status.UPCOMING),
            (12, "Belgian Grand Prix", "Spa", "2027-07-23T12:30:00", "2027-07-25T13:00:00", RaceWeekend.Status.UPCOMING),
            (13, "Hungarian Grand Prix", "Budapest", "2027-07-30T12:30:00", "2027-08-01T13:00:00", RaceWeekend.Status.UPCOMING),
            (14, "Italian Grand Prix", "Monza", "2027-09-03T12:30:00", "2027-09-05T13:00:00", RaceWeekend.Status.UPCOMING),
            (15, "Spanish Grand Prix (Madrid)", "Madrid", "2027-09-10T12:30:00", "2027-09-12T13:00:00", RaceWeekend.Status.UPCOMING),
            (16, "Azerbaijan Grand Prix", "Baku", "2027-09-24T10:30:00", "2027-09-26T11:00:00", RaceWeekend.Status.UPCOMING),
            (17, "Turkish Grand Prix", "Istanbul", "2027-10-01T11:30:00", "2027-10-03T12:00:00", RaceWeekend.Status.UPCOMING),
            (18, "Singapore Grand Prix", "Singapore", "2027-10-08T10:30:00", "2027-10-10T12:00:00", RaceWeekend.Status.UPCOMING),
            (19, "United States Grand Prix", "Austin", "2027-10-22T18:30:00", "2027-10-24T19:00:00", RaceWeekend.Status.UPCOMING),
            (20, "Mexico City Grand Prix", "Mexico City", "2027-10-29T19:30:00", "2027-10-31T20:00:00", RaceWeekend.Status.UPCOMING),
            (21, "Sao Paulo Grand Prix", "Sao Paulo", "2027-11-05T15:30:00", "2027-11-07T17:00:00", RaceWeekend.Status.UPCOMING),
            (22, "Las Vegas Grand Prix", "Las Vegas", "2027-11-18T03:30:00", "2027-11-20T06:00:00", RaceWeekend.Status.UPCOMING),
            (23, "Qatar Grand Prix", "Lusail", "2027-11-26T14:30:00", "2027-11-28T16:00:00", RaceWeekend.Status.UPCOMING),
            (24, "Abu Dhabi Grand Prix", "Abu Dhabi", "2027-12-03T10:30:00", "2027-12-05T13:00:00", RaceWeekend.Status.UPCOMING),
        ]
        weekend_objs = []
        for rnd, name, short, fp1_iso, race_iso, st in weekends_spec_2027:
            track = tracks_by_short[short]
            bands = compute_dynamic_reward_bands(
                track.overtaking_difficulty, track.dnf_rate, track.reward_multiplier
            )
            fp1_dt = datetime.fromisoformat(fp1_iso).replace(tzinfo=dt_timezone.utc)
            race_dt = datetime.fromisoformat(race_iso).replace(tzinfo=dt_timezone.utc)
            w, _ = RaceWeekend.objects.update_or_create(
                season=2027,
                round_number=rnd,
                defaults={
                    "name": name,
                    "track": track,
                    "fp1_end_at": fp1_dt,
                    "race_start_at": race_dt,
                    "status": st,
                    "dynamic_reward_pool": bands,
                },
            )
            weekend_objs.append(w)

        global_group, _ = LeaderboardGroup.objects.update_or_create(
            slug="global-paddock",
            defaults={
                "name": "Global Paddock",
                "description": "Main Corsa 2026 championship standings.",
                "is_global": True,
            },
        )
        papaya_group, _ = LeaderboardGroup.objects.update_or_create(
            slug="papaya-club",
            defaults={
                "name": "Papaya Sector",
                "description": "High-stake McLaren & midfield tacticians.",
                "is_global": False,
            },
        )

        demo_users = [
            ("lando_fan_04", "Lando Fan 04", "NOR", "McLaren", 415, 120, 4, "Papaya forever. Always betting big on Sector 2."),
            ("apex_tactician", "Maya Chen", "LEC", "Ferrari", 440, 60, 3, "Tifosi strategist chasing pole-to-flag perfection."),
            ("undercut_king", "Liam Vance", "VER", "Red Bull Racing", 345, 140, 2, "Early pit stops and high-stake podium swings."),
            ("drs_train", "Sora Takahashi", "PIA", "McLaren", 310, 80, 2, "Clean laps, zero penalties, maximum points."),
            ("box_box_now", "Elena Rossi", "HAM", "Ferrari", 265, 95, 1, "Out-of-pocket specialist & late-braking believer."),
        ]
        active_weekend = weekend_objs[0]
        for handle, display, fav_code, fav_team_name, w_pts, y_pts, streak, bio in demo_users:
            user, _ = User.objects.get_or_create(username=handle)
            prof, _ = PredictorProfile.objects.update_or_create(
                handle=handle,
                defaults={
                    "user": user,
                    "display_name": display,
                    "bio": bio,
                    "favorite_team": constructors_by_name.get(fav_team_name),
                    "favorite_driver": drivers_by_code.get(fav_code),
                    "weekly_points": w_pts,
                    "yearly_points": y_pts,
                    "total_points": w_pts + y_pts,
                    "streak": streak,
                },
            )
            global_group.members.add(prof)
            if fav_code in ("NOR", "PIA"):
                papaya_group.members.add(prof)

            driver = drivers_by_code[fav_code]
            idx = calculate_driver_weekend_index(
                driver.historical_avg_finish,
                driver.quali_pace_index,
                active_weekend.track.overtaking_difficulty,
                active_weekend.track.dnf_rate,
            )
            res = evaluate_potential_points(idx, 2, active_weekend.dynamic_reward_pool)
            WeeklyPrediction.objects.get_or_create(
                predictor=prof,
                weekend=active_weekend,
                slot_type=WeeklyPrediction.SlotType.RACE_1,
                defaults={
                    "topic": WeeklyPrediction.Topic.POSITION,
                    "driver": driver,
                    "predicted_position": 1 if fav_code in ("NOR", "VER") else 3,
                    "stake_level": 2,
                    "confidence_index": res.index_score,
                    "potential_points": res.potential_points,
                },
            )
            YearlyPrediction.objects.get_or_create(
                predictor=prof,
                season=2026,
                defaults={
                    "wdc_driver": driver,
                    "wcc_constructor": driver.constructor,
                    "bold_call": "Double podium at Silverstone in wet-to-dry conditions.",
                    "is_hidden": True,
                },
            )

        self.stdout.write(self.style.SUCCESS("Seeded Corsa 2026 grid, weekends, and leaderboard."))
