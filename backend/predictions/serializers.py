from rest_framework import serializers
from .models import (
    Constructor,
    Driver,
    LeaderboardGroup,
    PredictorProfile,
    RaceWeekend,
    Track,
    WeeklyPrediction,
    YearlyPrediction,
)


class ConstructorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Constructor
        fields = ["id", "name", "short_name", "color", "season_points"]


class DriverSerializer(serializers.ModelSerializer):
    constructor_name = serializers.CharField(source="constructor.name", read_only=True)
    constructor_color = serializers.CharField(source="constructor.color", read_only=True)

    class Meta:
        model = Driver
        fields = [
            "id",
            "code",
            "driver_number",
            "full_name",
            "constructor",
            "constructor_name",
            "constructor_color",
            "historical_avg_finish",
            "quali_pace_index",
            "is_active",
        ]


class TrackSerializer(serializers.ModelSerializer):
    class Meta:
        model = Track
        fields = [
            "id",
            "name",
            "country",
            "circuit_key",
            "short_name",
            "overtaking_difficulty",
            "dnf_rate",
            "reward_multiplier",
            "last_winner",
            "fastest_lap_holder",
        ]


class RaceWeekendSerializer(serializers.ModelSerializer):
    track = TrackSerializer(read_only=True)

    class Meta:
        model = RaceWeekend
        fields = [
            "id",
            "season",
            "round_number",
            "name",
            "track",
            "fp1_end_at",
            "race_start_at",
            "status",
            "openf1_meeting_key",
            "dynamic_reward_pool",
        ]


class WeeklyPredictionSerializer(serializers.ModelSerializer):
    predictor_handle = serializers.CharField(source="predictor.handle", read_only=True)
    driver_code = serializers.CharField(source="driver.code", read_only=True, default=None)
    driver_name = serializers.CharField(source="driver.full_name", read_only=True, default=None)
    weekend_name = serializers.CharField(source="weekend.name", read_only=True)

    class Meta:
        model = WeeklyPrediction
        fields = [
            "id",
            "predictor",
            "predictor_handle",
            "weekend",
            "weekend_name",
            "slot_type",
            "topic",
            "driver",
            "driver_code",
            "driver_name",
            "predicted_position",
            "predicted_text",
            "stake_level",
            "confidence_index",
            "potential_points",
            "awarded_points",
            "is_correct",
            "created_at",
        ]
        read_only_fields = [
            "confidence_index",
            "potential_points",
            "awarded_points",
            "is_correct",
            "created_at",
        ]


class YearlyPredictionSerializer(serializers.ModelSerializer):
    predictor_handle = serializers.CharField(source="predictor.handle", read_only=True)
    wdc_driver_name = serializers.SerializerMethodField()
    wcc_constructor_name = serializers.SerializerMethodField()

    class Meta:
        model = YearlyPrediction
        fields = [
            "id",
            "predictor",
            "predictor_handle",
            "season",
            "wdc_driver",
            "wdc_driver_name",
            "wcc_constructor",
            "wcc_constructor_name",
            "bold_call",
            "is_hidden",
            "awarded_points",
            "created_at",
        ]

    def get_wdc_driver_name(self, obj: YearlyPrediction) -> str:
        viewer_handle = self.context.get("viewer_handle")
        if obj.is_hidden and obj.predictor.handle != viewer_handle:
            return "HIDDEN UNTIL SEASON END"
        return f"{obj.wdc_driver.code} · {obj.wdc_driver.full_name}"

    def get_wcc_constructor_name(self, obj: YearlyPrediction) -> str:
        viewer_handle = self.context.get("viewer_handle")
        if obj.is_hidden and obj.predictor.handle != viewer_handle:
            return "HIDDEN UNTIL SEASON END"
        return obj.wcc_constructor.name


class LeaderboardEntrySerializer(serializers.ModelSerializer):
    rank = serializers.IntegerField(read_only=True)
    display_points = serializers.IntegerField(read_only=True)
    favorite_driver_code = serializers.CharField(
        source="favorite_driver.code", read_only=True, default=None
    )
    favorite_team_name = serializers.CharField(
        source="favorite_team.name", read_only=True, default=None
    )
    favorite_team_short = serializers.CharField(
        source="favorite_team.short_name", read_only=True, default=None
    )
    favorite_team_color = serializers.CharField(
        source="favorite_team.color", read_only=True, default=None
    )
    predictions_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = PredictorProfile
        fields = [
            "id",
            "rank",
            "display_name",
            "handle",
            "favorite_driver_code",
            "favorite_team_name",
            "favorite_team_short",
            "favorite_team_color",
            "weekly_points",
            "yearly_points",
            "total_points",
            "display_points",
            "streak",
            "predictions_count",
        ]


class PredictorProfileSerializer(serializers.ModelSerializer):
    favorite_driver_code = serializers.CharField(
        source="favorite_driver.code", read_only=True, default=None
    )
    favorite_driver_name = serializers.CharField(
        source="favorite_driver.full_name", read_only=True, default=None
    )
    favorite_team_name = serializers.CharField(
        source="favorite_team.name", read_only=True, default=None
    )
    favorite_team_short = serializers.CharField(
        source="favorite_team.short_name", read_only=True, default=None
    )
    favorite_team_color = serializers.CharField(
        source="favorite_team.color", read_only=True, default=None
    )

    class Meta:
        model = PredictorProfile
        fields = [
            "id",
            "display_name",
            "handle",
            "bio",
            "avatar_url",
            "favorite_team",
            "favorite_team_name",
            "favorite_team_short",
            "favorite_team_color",
            "favorite_driver",
            "favorite_driver_code",
            "favorite_driver_name",
            "helmet_config",
            "weekly_points",
            "yearly_points",
            "total_points",
            "streak",
        ]
        read_only_fields = ["id", "handle", "weekly_points", "yearly_points", "total_points", "streak"]


class LeaderboardGroupSerializer(serializers.ModelSerializer):
    member_count = serializers.IntegerField(source="members.count", read_only=True)

    class Meta:
        model = LeaderboardGroup
        fields = ["id", "name", "slug", "description", "is_global", "member_count"]
