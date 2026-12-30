from django.conf import settings
from django.contrib.auth import get_user_model, logout
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import connection, transaction
from django.db.models import Count, Q
from django.middleware.csrf import get_token
from django.utils.text import slugify
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.decorators import permission_classes
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response

from .models import (
    Constructor,
    Driver,
    LeaderboardGroup,
    PredictorProfile,
    RaceWeekend,
    WeeklyPrediction,
    YearlyPrediction,
)
from .openf1_client import fetch_openf1_drivers
from .scoring import (
    calculate_driver_weekend_index,
    compute_dynamic_reward_bands,
    evaluate_potential_points,
    score_prediction_against_result,
)
from .serializers import (
    ConstructorSerializer,
    DriverSerializer,
    LeaderboardEntrySerializer,
    LeaderboardGroupSerializer,
    PredictorProfileSerializer,
    RaceWeekendSerializer,
    WeeklyPredictionSerializer,
    YearlyPredictionSerializer,
)

User = get_user_model()


def _get_or_create_predictor_for_user(user) -> PredictorProfile:
    profile = PredictorProfile.objects.filter(user=user).first()
    if profile:
        return profile

    base_handle = slugify(user.get_username())[:50].strip("-") or f"racer-{user.pk}"
    handle = base_handle
    suffix = 2
    while PredictorProfile.objects.filter(handle=handle).exists():
        suffix_text = f"-{suffix}"
        handle = f"{base_handle[:50 - len(suffix_text)]}{suffix_text}"
        suffix += 1

    profile, created = PredictorProfile.objects.get_or_create(
        user=user,
        defaults={
            "handle": handle,
            "display_name": user.get_full_name().strip()
            or user.get_username().replace("_", " ").title(),
        },
    )
    if created:
        global_board = LeaderboardGroup.objects.filter(is_global=True).first()
        if global_board:
            global_board.members.add(profile)
    return profile


@api_view(["GET"])
@permission_classes([AllowAny])
@ensure_csrf_cookie
def csrf_token(request):
    return Response({"csrfToken": get_token(request)})


@api_view(["GET"])
@permission_classes([AllowAny])
def auth_status(request):
    if not request.user.is_authenticated:
        return Response({"authenticated": False})

    profile = _get_or_create_predictor_for_user(request.user)
    return Response(
        {
            "authenticated": True,
            "user": {
                "id": request.user.pk,
                "email": request.user.email,
                "display_name": profile.display_name,
                "handle": profile.handle,
                "avatar_url": profile.avatar_url,
            },
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def oauth_providers(request):
    providers = settings.SOCIALACCOUNT_PROVIDERS
    return Response(
        {
            provider: bool(
                providers[provider]["APP"]["client_id"]
                and providers[provider]["APP"]["secret"]
            )
            for provider in ("google", "discord")
        }
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def auth_logout(request):
    logout(request)
    return Response({"authenticated": False})


@api_view(["GET"])
def health_check(request):
    return Response(
        {
            "status": "ok",
            "database_engine": connection.vendor,
        }
    )


@api_view(["GET"])
def list_weekends(request):
    weekends = RaceWeekend.objects.select_related("track").all()
    return Response(RaceWeekendSerializer(weekends, many=True).data)


@api_view(["GET"])
def list_drivers(request):
    drivers = Driver.objects.select_related("constructor").filter(is_active=True)
    return Response(DriverSerializer(drivers, many=True).data)


@api_view(["GET"])
def list_constructors(request):
    constructors = Constructor.objects.all()
    return Response(ConstructorSerializer(constructors, many=True).data)


def _parse_optional_int(value, field_name: str, min_val: int | None = None, max_val: int | None = None) -> int | None:
    if value is None or value == "":
        return None
    try:
        parsed = int(value)
    except (TypeError, ValueError) as exc:
        raise DjangoValidationError(f"{field_name} must be a valid integer.") from exc
    if min_val is not None and parsed < min_val:
        raise DjangoValidationError(f"{field_name} must be >= {min_val}.")
    if max_val is not None and parsed > max_val:
        raise DjangoValidationError(f"{field_name} must be <= {max_val}.")
    return parsed


@api_view(["POST"])
def preview_score(request):
    """Preview the Analysis Engine output before locking in a prediction."""
    weekend_id = request.data.get("weekend")
    driver_id = request.data.get("driver")
    try:
        stake_level = _parse_optional_int(request.data.get("stake_level", 1), "stake_level", 1, 3) or 1
        quali_position = _parse_optional_int(request.data.get("quali_position"), "quali_position", 1, 20)
        grid_penalty = _parse_optional_int(request.data.get("grid_penalty_places", 0), "grid_penalty_places", 0, 20) or 0
    except DjangoValidationError as exc:
        return Response({"detail": exc.messages}, status=status.HTTP_400_BAD_REQUEST)
    slot_type = request.data.get("slot_type", WeeklyPrediction.SlotType.RACE_1)

    weekend = RaceWeekend.objects.select_related("track").filter(id=weekend_id).first()
    if not weekend:
        return Response({"detail": "Race weekend not found."}, status=status.HTTP_404_NOT_FOUND)

    track = weekend.track
    reward_bands = weekend.dynamic_reward_pool or compute_dynamic_reward_bands(
        track.overtaking_difficulty, track.dnf_rate, track.reward_multiplier
    )

    driver = Driver.objects.filter(id=driver_id).first() if driver_id else None
    avg_finish = driver.historical_avg_finish if driver else 10.0
    quali_pace = driver.quali_pace_index if driver else 55.0

    index_score = calculate_driver_weekend_index(
        historical_avg_finish=avg_finish,
        quali_pace_index=quali_pace,
        overtaking_difficulty=track.overtaking_difficulty,
        dnf_rate=track.dnf_rate,
        quali_position=quali_position,
        grid_penalty_places=grid_penalty,
    )
    analysis = evaluate_potential_points(
        index_score=index_score,
        stake_level=stake_level,
        reward_bands=reward_bands,
        is_out_of_pocket=(slot_type == WeeklyPrediction.SlotType.OUT_OF_POCKET),
    )
    return Response(
        {
            "confidence_index": analysis.index_score,
            "band": analysis.band,
            "potential_points": analysis.potential_points,
            "reward_bands": reward_bands,
        }
    )


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
def weekly_predictions(request):
    if request.method == "GET":
        qs = WeeklyPrediction.objects.select_related(
            "predictor", "weekend", "driver"
        ).all()
        handle = request.query_params.get("handle")
        weekend_id = request.query_params.get("weekend_id")
        if handle:
            qs = qs.filter(predictor__handle=handle.strip().lower())
        if weekend_id:
            qs = qs.filter(weekend_id=weekend_id)
        return Response(WeeklyPredictionSerializer(qs, many=True).data)

    weekend_id = request.data.get("weekend")
    weekend = RaceWeekend.objects.select_related("track").filter(id=weekend_id).first()
    if not weekend:
        return Response({"detail": "Race weekend not found."}, status=status.HTTP_404_NOT_FOUND)
    if weekend.status in (RaceWeekend.Status.LOCKED, RaceWeekend.Status.SCORED):
        return Response(
            {"detail": "Predictions are locked for this race weekend."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    slot_type = request.data.get("slot_type")
    if slot_type not in WeeklyPrediction.SlotType.values:
        return Response({"detail": "Invalid prediction slot_type."}, status=status.HTTP_400_BAD_REQUEST)

    topic = request.data.get("topic")
    if topic not in WeeklyPrediction.Topic.values:
        return Response({"detail": "Invalid prediction topic."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        predicted_position = _parse_optional_int(
            request.data.get("predicted_position"), "predicted_position", 1, 20
        )
        stake_level = _parse_optional_int(
            request.data.get("stake_level", 1), "stake_level", 1, 3
        ) or 1
        quali_position = _parse_optional_int(
            request.data.get("quali_position"), "quali_position", 1, 20
        )
        grid_penalty = _parse_optional_int(
            request.data.get("grid_penalty_places", 0), "grid_penalty_places", 0, 20
        ) or 0
    except DjangoValidationError as exc:
        return Response({"detail": exc.messages}, status=status.HTTP_400_BAD_REQUEST)

    driver_id = request.data.get("driver")
    predicted_text = request.data.get("predicted_text", "")
    if slot_type == WeeklyPrediction.SlotType.OUT_OF_POCKET:
        predicted_position = None

    driver = Driver.objects.filter(id=driver_id).first() if driver_id else None
    track = weekend.track
    reward_bands = weekend.dynamic_reward_pool or compute_dynamic_reward_bands(
        track.overtaking_difficulty, track.dnf_rate, track.reward_multiplier
    )

    index_score = calculate_driver_weekend_index(
        historical_avg_finish=driver.historical_avg_finish if driver else 10.0,
        quali_pace_index=driver.quali_pace_index if driver else 55.0,
        overtaking_difficulty=track.overtaking_difficulty,
        dnf_rate=track.dnf_rate,
        quali_position=quali_position,
        grid_penalty_places=grid_penalty,
    )
    analysis = evaluate_potential_points(
        index_score=index_score,
        stake_level=stake_level,
        reward_bands=reward_bands,
        is_out_of_pocket=(slot_type == WeeklyPrediction.SlotType.OUT_OF_POCKET),
    )

    predictor = _get_or_create_predictor_for_user(request.user)
    candidate = WeeklyPrediction(
        predictor=predictor,
        weekend=weekend,
        slot_type=slot_type,
        topic=topic,
        driver=driver,
        predicted_position=predicted_position,
        predicted_text=predicted_text,
        stake_level=stake_level,
        confidence_index=analysis.index_score,
        potential_points=analysis.potential_points,
    )
    try:
        candidate.clean()
    except DjangoValidationError as exc:
        return Response({"detail": exc.messages}, status=status.HTTP_400_BAD_REQUEST)

    prediction, _ = WeeklyPrediction.objects.update_or_create(
        predictor=predictor,
        weekend=weekend,
        slot_type=slot_type,
        defaults={
            "topic": topic,
            "driver": driver,
            "predicted_position": predicted_position,
            "predicted_text": predicted_text,
            "stake_level": stake_level,
            "confidence_index": analysis.index_score,
            "potential_points": analysis.potential_points,
        },
    )

    return Response(WeeklyPredictionSerializer(prediction).data, status=status.HTTP_201_CREATED)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
def yearly_predictions(request):
    viewer_handle = request.query_params.get("handle", "").strip().lower()
    if request.method == "GET":
        qs = YearlyPrediction.objects.select_related(
            "predictor", "wdc_driver", "wcc_constructor"
        ).all()
        if request.query_params.get("mine") == "1" and viewer_handle:
            qs = qs.filter(predictor__handle=viewer_handle)
        serializer = YearlyPredictionSerializer(
            qs, many=True, context={"viewer_handle": viewer_handle}
        )
        return Response(serializer.data)

    try:
        season = _parse_optional_int(request.data.get("season", 2026), "season", 2020, 2100) or 2026
        wdc_driver_id = _parse_optional_int(request.data.get("wdc_driver"), "wdc_driver", 1)
        wcc_constructor_id = _parse_optional_int(request.data.get("wcc_constructor"), "wcc_constructor", 1)
    except DjangoValidationError as exc:
        return Response({"detail": exc.messages}, status=status.HTTP_400_BAD_REQUEST)

    bold_call = request.data.get("bold_call", "")

    wdc_driver = Driver.objects.filter(id=wdc_driver_id).first() if wdc_driver_id else None
    wcc_constructor = (
        Constructor.objects.filter(id=wcc_constructor_id).first() if wcc_constructor_id else None
    )
    if not wdc_driver or not wcc_constructor:
        return Response(
            {"detail": "Valid WDC driver and WCC constructor are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    predictor = _get_or_create_predictor_for_user(request.user)
    yp, _ = YearlyPrediction.objects.update_or_create(
        predictor=predictor,
        season=season,
        defaults={
            "wdc_driver": wdc_driver,
            "wcc_constructor": wcc_constructor,
            "bold_call": bold_call,
            "is_hidden": True,
        },
    )
    serializer = YearlyPredictionSerializer(yp, context={"viewer_handle": predictor.handle})
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([IsAdminUser])
@transaction.atomic
def score_weekend(request, weekend_id: int):
    """Score all weekly predictions for a race weekend given driver_code -> position map."""
    weekend = RaceWeekend.objects.filter(id=weekend_id).first()
    if not weekend:
        return Response({"detail": "Race weekend not found."}, status=status.HTTP_404_NOT_FOUND)

    results_by_code: dict[str, int] = request.data.get("results", {})
    oop_winners: list[int] = request.data.get("out_of_pocket_winner_ids", [])

    predictions = WeeklyPrediction.objects.select_related("predictor", "driver").filter(
        weekend=weekend
    )
    scored_count = 0
    for pred in predictions:
        was_already_scored = pred.is_correct is not None
        if pred.slot_type == WeeklyPrediction.SlotType.OUT_OF_POCKET:
            is_hit = pred.id in oop_winners
            pts = pred.potential_points if is_hit else 0
        else:
            actual_pos = results_by_code.get(pred.driver.code) if pred.driver else None
            is_hit, pts = score_prediction_against_result(
                pred.predicted_position, actual_pos, pred.potential_points
            )

        delta = pts - pred.awarded_points
        pred.is_correct = is_hit
        pred.awarded_points = pts
        pred.save(update_fields=["is_correct", "awarded_points"])

        profile = pred.predictor
        profile.weekly_points += delta
        profile.total_points = profile.weekly_points + profile.yearly_points
        if not was_already_scored:
            profile.streak = profile.streak + 1 if is_hit else 0
        profile.save(update_fields=["weekly_points", "total_points", "streak"])
        scored_count += 1

    weekend.status = RaceWeekend.Status.SCORED
    weekend.save(update_fields=["status"])
    return Response({"weekend": weekend.name, "scored_predictions": scored_count})


@api_view(["GET"])
def leaderboard(request):
    query = request.query_params.get("q", "").strip()
    group_slug = request.query_params.get("group", "").strip()
    mode = request.query_params.get("mode", "combined").strip().lower()
    if mode not in ("combined", "weekly"):
        mode = "combined"

    profiles = PredictorProfile.objects.select_related(
        "favorite_driver", "favorite_team"
    ).annotate(predictions_count=Count("weekly_predictions"))
    if group_slug:
        profiles = profiles.filter(leaderboards__slug=group_slug)
    if query:
        profiles = profiles.filter(
            Q(handle__icontains=query) | Q(display_name__icontains=query)
        )

    if mode == "weekly":
        profiles = profiles.order_by("-weekly_points", "-total_points", "handle")
    else:
        profiles = profiles.order_by("-total_points", "-weekly_points", "handle")

    ranked = []
    for idx, prof in enumerate(profiles, start=1):
        prof.rank = idx
        prof.display_points = prof.weekly_points if mode == "weekly" else prof.total_points
        ranked.append(prof)

    groups = LeaderboardGroup.objects.all()
    return Response(
        {
            "mode": mode,
            "entries": LeaderboardEntrySerializer(ranked, many=True).data,
            "groups": LeaderboardGroupSerializer(groups, many=True).data,
        }
    )


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticatedOrReadOnly])
def profile_detail(request, handle: str):
    clean_handle = handle.strip().lower()
    profile = PredictorProfile.objects.filter(handle=clean_handle).first()
    if not profile:
        return Response({"detail": "Profile not found."}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "PATCH":
        if profile.user_id != request.user.id:
            return Response(
                {"detail": "You can only update your own profile."},
                status=status.HTTP_403_FORBIDDEN,
            )
        display_name = request.data.get("display_name")
        bio = request.data.get("bio")
        avatar_url = request.data.get("avatar_url")
        favorite_team_id = request.data.get("favorite_team")
        favorite_driver_id = request.data.get("favorite_driver")

        if display_name is not None:
            cleaned_name = str(display_name).strip()
            if not cleaned_name:
                return Response(
                    {"detail": "display_name cannot be empty."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            profile.display_name = cleaned_name[:80]
        if bio is not None:
            profile.bio = str(bio).strip()[:500]
        if avatar_url is not None:
            profile.avatar_url = str(avatar_url).strip()[:200]
        if "favorite_team" in request.data:
            if favorite_team_id in (None, ""):
                profile.favorite_team = None
            else:
                try:
                    team_id = _parse_optional_int(favorite_team_id, "favorite_team", 1)
                except DjangoValidationError as exc:
                    return Response({"detail": exc.messages}, status=status.HTTP_400_BAD_REQUEST)
                team = Constructor.objects.filter(id=team_id).first()
                if not team:
                    return Response(
                        {"detail": "Favorite team not found."},
                        status=status.HTTP_404_NOT_FOUND,
                    )
                profile.favorite_team = team
        if "favorite_driver" in request.data:
            if favorite_driver_id in (None, ""):
                profile.favorite_driver = None
            else:
                try:
                    driver_id = _parse_optional_int(favorite_driver_id, "favorite_driver", 1)
                except DjangoValidationError as exc:
                    return Response({"detail": exc.messages}, status=status.HTTP_400_BAD_REQUEST)
                driver = Driver.objects.filter(id=driver_id).first()
                if not driver:
                    return Response(
                        {"detail": "Favorite driver not found."},
                        status=status.HTTP_404_NOT_FOUND,
                    )
                profile.favorite_driver = driver
        if "helmet_config" in request.data and isinstance(request.data["helmet_config"], dict):
            profile.helmet_config = request.data["helmet_config"]
        profile.save()

    profile = PredictorProfile.objects.select_related(
        "favorite_team", "favorite_driver"
    ).get(id=profile.id)

    all_profiles = list(
        PredictorProfile.objects.order_by("-total_points", "-weekly_points", "handle").values_list(
            "id", flat=True
        )
    )
    global_rank = all_profiles.index(profile.id) + 1 if profile.id in all_profiles else 1

    preds = profile.weekly_predictions.select_related("weekend", "driver").all()
    scored_preds = [p for p in preds if p.is_correct is not None]
    hits = sum(1 for p in scored_preds if p.is_correct)
    hit_rate = round((hits / len(scored_preds)) * 100) if scored_preds else 0

    groups_data = []
    for grp in profile.leaderboards.all():
        member_ids = list(
            grp.members.order_by("-total_points", "-weekly_points", "handle").values_list(
                "id", flat=True
            )
        )
        rank_in_group = member_ids.index(profile.id) + 1 if profile.id in member_ids else 1
        groups_data.append(
            {
                "id": grp.id,
                "name": grp.name,
                "slug": grp.slug,
                "description": grp.description,
                "is_global": grp.is_global,
                "member_count": len(member_ids),
                "rank": rank_in_group,
            }
        )

    return Response(
        {
            "profile": PredictorProfileSerializer(profile).data,
            "stats": {
                "global_rank": global_rank,
                "total_points": profile.total_points,
                "weekly_points": profile.weekly_points,
                "yearly_points": profile.yearly_points,
                "streak": profile.streak,
                "predictions_count": len(preds),
                "scored_count": len(scored_preds),
                "hits_count": hits,
                "hit_rate": hit_rate,
            },
            "leaderboards": groups_data,
            "recent_predictions": WeeklyPredictionSerializer(preds[:6], many=True).data,
        }
    )


@api_view(["POST"])
@permission_classes([IsAdminUser])
def sync_openf1(request):
    data, source = fetch_openf1_drivers()
    return Response({"source": source, "drivers_count": len(data)})
