from datetime import timedelta
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from .models import Constructor, Driver, RaceWeekend, WeeklyPrediction
from .scoring import (
    calculate_driver_weekend_index,
    compute_dynamic_reward_bands,
    evaluate_potential_points,
    score_prediction_against_result,
)

User = get_user_model()


class ScoringEngineTests(TestCase):
    def test_dynamic_reward_bands_and_index(self):
        bands = compute_dynamic_reward_bands(0.5, 0.15, 1.2)
        self.assertIn("FAVORITE", bands)
        self.assertIn("UNDERDOG", bands)
        idx = calculate_driver_weekend_index(
            historical_avg_finish=3.0,
            quali_pace_index=92.0,
            overtaking_difficulty=0.4,
            dnf_rate=0.12,
            quali_position=1,
            grid_penalty_places=0,
        )
        self.assertGreater(idx, 70.0)
        res = evaluate_potential_points(idx, stake_level=3, reward_bands=bands)
        self.assertEqual(res.band, "FAVORITE")
        self.assertGreater(res.potential_points, 0)

    def test_score_prediction_exact_and_near(self):
        hit_exact, pts_exact = score_prediction_against_result(1, 1, 100)
        hit_near, pts_near = score_prediction_against_result(2, 1, 100)
        miss, pts_miss = score_prediction_against_result(5, 1, 100)
        self.assertTrue(hit_exact)
        self.assertEqual(pts_exact, 125)
        self.assertTrue(hit_near)
        self.assertEqual(pts_near, 50)
        self.assertFalse(miss)
        self.assertEqual(pts_miss, 0)


class PredictionsApiTests(TestCase):
    def setUp(self):
        call_command("seed_corsa")
        self.client = APIClient()
        self.weekend = RaceWeekend.objects.first()
        self.driver = Driver.objects.get(code="NOR")

    def authenticate(self, username):
        user = User.objects.create_user(username=username)
        self.client.force_authenticate(user=user)
        return user

    def test_prediction_writes_require_authentication_and_use_authenticated_identity(self):
        # Out-of-pocket slot cannot use RACE topic POSITION
        payload = {
            "handle": "spoofed_handle",
            "weekend": self.weekend.id,
            "slot_type": WeeklyPrediction.SlotType.OUT_OF_POCKET,
            "topic": WeeklyPrediction.Topic.POSITION,
            "driver": self.driver.id,
            "predicted_position": 1,
            "stake_level": 2,
        }
        anonymous_res = self.client.post(
            reverse("weekly-predictions"),
            payload,
            format="json",
        )
        anonymous_yearly_res = self.client.post(
            reverse("yearly-predictions"), {}, format="json"
        )
        self.assertEqual(anonymous_res.status_code, 403)
        self.assertEqual(anonymous_yearly_res.status_code, 403)

        user = self.authenticate("test_racer")
        res = self.client.post(
            reverse("weekly-predictions"),
            payload,
            format="json",
        )
        self.assertEqual(res.status_code, 400)

        # Valid out-of-pocket prediction
        res_ok = self.client.post(
            reverse("weekly-predictions"),
            {
                "handle": "spoofed_handle",
                "weekend": self.weekend.id,
                "slot_type": WeeklyPrediction.SlotType.OUT_OF_POCKET,
                "topic": WeeklyPrediction.Topic.LIFESTYLE,
                "predicted_text": "Lando arrives in a custom neon bucket hat",
                "stake_level": 3,
            },
            format="json",
        )
        self.assertEqual(res_ok.status_code, 201)
        self.assertGreater(res_ok.data["potential_points"], 0)
        prediction = WeeklyPrediction.objects.get(weekend=self.weekend, predictor__user=user)
        self.assertEqual(prediction.predictor.user, user)

    def test_leaderboard_search_and_scoring(self):
        res = self.client.get(reverse("leaderboard"), {"q": "lando"})
        self.assertEqual(res.status_code, 200)
        self.assertGreaterEqual(len(res.data["entries"]), 1)

        anonymous_score_res = self.client.post(
            reverse("weekend-score", args=[self.weekend.id]),
            {"results": {"NOR": 1, "LEC": 3, "VER": 2}},
            format="json",
        )
        self.assertEqual(anonymous_score_res.status_code, 403)
        admin = User.objects.create_superuser(username="scoring_admin", password="test")
        self.client.force_authenticate(user=admin)
        score_res = self.client.post(
            reverse("weekend-score", args=[self.weekend.id]),
            {"results": {"NOR": 1, "LEC": 3, "VER": 2}},
            format="json",
        )
        self.assertEqual(score_res.status_code, 200)
        self.weekend.refresh_from_db()
        self.assertEqual(self.weekend.status, RaceWeekend.Status.SCORED)

    def test_invalid_inputs_return_400_and_preserve_existing(self):
        user = self.authenticate("safe_racer")
        # Create a valid RACE_1 pick
        res1 = self.client.post(
            reverse("weekly-predictions"),
            {
                "handle": "safe_racer",
                "weekend": self.weekend.id,
                "slot_type": WeeklyPrediction.SlotType.RACE_1,
                "topic": WeeklyPrediction.Topic.POSITION,
                "driver": self.driver.id,
                "predicted_position": 1,
                "stake_level": 2,
            },
            format="json",
        )
        self.assertEqual(res1.status_code, 201)
        prediction = WeeklyPrediction.objects.get(weekend=self.weekend, predictor__user=user)
        self.assertEqual(prediction.predictor.user, user)

        # Attempt invalid topic on same slot: should return 400 and keep existing pick
        res_bad = self.client.post(
            reverse("weekly-predictions"),
            {
                "handle": "safe_racer",
                "weekend": self.weekend.id,
                "slot_type": WeeklyPrediction.SlotType.RACE_1,
                "topic": WeeklyPrediction.Topic.LIFESTYLE,
                "stake_level": 2,
            },
            format="json",
        )
        self.assertEqual(res_bad.status_code, 400)
        self.assertEqual(
            WeeklyPrediction.objects.filter(
                predictor__user=user,
                weekend=self.weekend,
                slot_type=WeeklyPrediction.SlotType.RACE_1,
            ).count(),
            1,
        )

        # Non-integer stake_level should return 400, not 500
        res_bad_int = self.client.post(
            reverse("preview-score"),
            {"weekend": self.weekend.id, "stake_level": "not-an-int"},
            format="json",
        )
        self.assertEqual(res_bad_int.status_code, 400)

    def test_leaderboard_modes_and_profile_update(self):
        # 11 2026 F1 constructors should be seeded
        self.assertEqual(Constructor.objects.count(), 11)

        combined = self.client.get(reverse("leaderboard"), {"mode": "combined"})
        weekly = self.client.get(reverse("leaderboard"), {"mode": "weekly"})
        self.assertEqual(combined.status_code, 200)
        self.assertEqual(weekly.status_code, 200)
        # lando_fan_04 leads combined (535), apex_tactician leads weekly (440)
        self.assertEqual(combined.data["entries"][0]["handle"], "lando_fan_04")
        self.assertEqual(weekly.data["entries"][0]["handle"], "apex_tactician")

        cadillac = Constructor.objects.get(name="Cadillac")
        self.authenticate("another_racer")
        forbidden_res = self.client.patch(
            reverse("profile-detail", args=["lando_fan_04"]),
            {"display_name": "Not Lando"},
            format="json",
        )
        self.assertEqual(forbidden_res.status_code, 403)

        owner = User.objects.get(username="lando_fan_04")
        self.client.force_authenticate(user=owner)
        patch_res = self.client.patch(
            reverse("profile-detail", args=["lando_fan_04"]),
            {
                "display_name": "Lando Cadillac",
                "bio": "Testing 2026 gold theme",
                "favorite_team": cadillac.id,
            },
            format="json",
        )
        self.assertEqual(patch_res.status_code, 200)
        self.assertEqual(patch_res.data["profile"]["favorite_team_name"], "Cadillac")
        self.assertEqual(patch_res.data["profile"]["display_name"], "Lando Cadillac")
        self.assertEqual(patch_res.data["stats"]["global_rank"], 1)
        self.assertGreaterEqual(len(patch_res.data["leaderboards"]), 1)
