from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models


class Constructor(models.Model):
    name = models.CharField(max_length=100, unique=True)
    short_name = models.CharField(max_length=20)
    color = models.CharField(max_length=16, default="#D2FF00")
    season_points = models.IntegerField(default=0)

    class Meta:
        ordering = ["-season_points", "name"]

    def __str__(self) -> str:
        return self.name


class Driver(models.Model):
    code = models.CharField(max_length=8, unique=True)
    driver_number = models.IntegerField(unique=True)
    full_name = models.CharField(max_length=120)
    constructor = models.ForeignKey(
        Constructor, on_delete=models.CASCADE, related_name="drivers"
    )
    historical_avg_finish = models.FloatField(default=10.0)
    quali_pace_index = models.FloatField(default=50.0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["driver_number"]

    def __str__(self) -> str:
        return f"{self.code} - {self.full_name}"


class Track(models.Model):
    name = models.CharField(max_length=120, unique=True)
    country = models.CharField(max_length=80)
    circuit_key = models.IntegerField(null=True, blank=True)
    short_name = models.CharField(max_length=40)
    overtaking_difficulty = models.FloatField(default=0.5)
    dnf_rate = models.FloatField(default=0.12)
    reward_multiplier = models.FloatField(default=1.0)
    last_winner = models.CharField(max_length=120, blank=True)
    fastest_lap_holder = models.CharField(max_length=120, blank=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return f"{self.name} ({self.country})"


class RaceWeekend(models.Model):
    class Status(models.TextChoices):
        UPCOMING = "UPCOMING", "Upcoming"
        OPEN = "OPEN", "Open (Pre-FP1)"
        LOCKED = "LOCKED", "Locked"
        SCORED = "SCORED", "Scored"

    season = models.IntegerField(default=2026)
    round_number = models.IntegerField()
    name = models.CharField(max_length=140)
    track = models.ForeignKey(Track, on_delete=models.CASCADE, related_name="weekends")
    fp1_end_at = models.DateTimeField()
    race_start_at = models.DateTimeField()
    status = models.CharField(
        max_length=16, choices=Status.choices, default=Status.OPEN
    )
    openf1_meeting_key = models.IntegerField(null=True, blank=True)
    dynamic_reward_pool = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["season", "round_number"]
        unique_together = ("season", "round_number")

    def __str__(self) -> str:
        return f"R{self.round_number:02d} {self.name} ({self.season})"


class PredictorProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="predictor_profile",
    )
    display_name = models.CharField(max_length=80)
    handle = models.SlugField(max_length=50, unique=True)
    bio = models.TextField(blank=True, default="")
    avatar_url = models.URLField(blank=True, default="")
    favorite_team = models.ForeignKey(
        Constructor,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="fan_profiles",
    )
    favorite_driver = models.ForeignKey(
        Driver, on_delete=models.SET_NULL, null=True, blank=True
    )
    helmet_config = models.JSONField(default=dict, blank=True)
    weekly_points = models.IntegerField(default=0)
    yearly_points = models.IntegerField(default=0)
    total_points = models.IntegerField(default=0)
    streak = models.IntegerField(default=0)

    class Meta:
        ordering = ["-total_points", "handle"]

    def recalculate_totals(self) -> None:
        self.total_points = self.weekly_points + self.yearly_points
        self.save(update_fields=["total_points"])

    def __str__(self) -> str:
        return f"@{self.handle} ({self.total_points} pts)"


class WeeklyPrediction(models.Model):
    class SlotType(models.TextChoices):
        RACE_1 = "RACE_1", "Race Prediction 1"
        RACE_2 = "RACE_2", "Race Prediction 2"
        OUT_OF_POCKET = "OUT_OF_POCKET", "Out of Pocket"

    class Topic(models.TextChoices):
        POSITION = "POSITION", "Race Position"
        QUALI_POSITION = "QUALI_POSITION", "Qualifying Position"
        CRASHES = "CRASHES", "Crashes / Safety Car"
        DOTD = "DOTD", "Driver of the Day"
        DNF_DNS = "DNF_DNS", "DNF / DNS"
        TECHNICAL = "TECHNICAL", "Technical Call"
        LIFESTYLE = "LIFESTYLE", "Lifestyle / Paddock"
        RANDOM_DROP = "RANDOM_DROP", "Random Drop"

    RACE_TOPICS = {Topic.POSITION, Topic.QUALI_POSITION, Topic.CRASHES, Topic.DOTD, Topic.DNF_DNS}
    OOP_TOPICS = {Topic.TECHNICAL, Topic.LIFESTYLE, Topic.RANDOM_DROP}

    predictor = models.ForeignKey(
        PredictorProfile, on_delete=models.CASCADE, related_name="weekly_predictions"
    )
    weekend = models.ForeignKey(
        RaceWeekend, on_delete=models.CASCADE, related_name="predictions"
    )
    slot_type = models.CharField(max_length=20, choices=SlotType.choices)
    topic = models.CharField(max_length=20, choices=Topic.choices)
    driver = models.ForeignKey(
        Driver, on_delete=models.SET_NULL, null=True, blank=True
    )
    predicted_position = models.IntegerField(null=True, blank=True)
    predicted_text = models.CharField(max_length=240, blank=True)
    stake_level = models.IntegerField(default=1)
    confidence_index = models.FloatField(default=50.0)
    potential_points = models.IntegerField(default=25)
    awarded_points = models.IntegerField(default=0)
    is_correct = models.BooleanField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("predictor", "weekend", "slot_type")

    def clean(self) -> None:
        if self.stake_level < 1 or self.stake_level > 3:
            raise ValidationError("Stake level must be between 1 and 3.")
        if self.slot_type in (self.SlotType.RACE_1, self.SlotType.RACE_2):
            if self.topic not in self.RACE_TOPICS:
                raise ValidationError(
                    "Race slots must use a race-related topic (Position, Quali, Crashes, DOTD, DNF/DNS)."
                )
        elif self.slot_type == self.SlotType.OUT_OF_POCKET:
            if self.topic not in self.OOP_TOPICS:
                raise ValidationError(
                    "Out-of-pocket slot must use Technical, Lifestyle, or Random Drop."
                )

    def __str__(self) -> str:
        return f"{self.predictor.handle} | {self.weekend} | {self.slot_type}"


class YearlyPrediction(models.Model):
    predictor = models.ForeignKey(
        PredictorProfile, on_delete=models.CASCADE, related_name="yearly_predictions"
    )
    season = models.IntegerField(default=2026)
    wdc_driver = models.ForeignKey(
        Driver, on_delete=models.CASCADE, related_name="wdc_picks"
    )
    wcc_constructor = models.ForeignKey(
        Constructor, on_delete=models.CASCADE, related_name="wcc_picks"
    )
    bold_call = models.CharField(max_length=240, blank=True)
    is_hidden = models.BooleanField(default=True)
    awarded_points = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-season", "-created_at"]
        unique_together = ("predictor", "season")

    def __str__(self) -> str:
        return f"{self.predictor.handle} {self.season} WDC/WCC"


class LeaderboardGroup(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    is_global = models.BooleanField(default=False)
    members = models.ManyToManyField(
        PredictorProfile, related_name="leaderboards", blank=True
    )

    class Meta:
        ordering = ["-is_global", "name"]

    def __str__(self) -> str:
        return self.name
