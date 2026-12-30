from django.urls import path
from . import views

urlpatterns = [
    path("auth/csrf/", views.csrf_token, name="auth-csrf"),
    path("auth/me/", views.auth_status, name="auth-status"),
    path("auth/logout/", views.auth_logout, name="auth-logout"),
    path("auth/providers/", views.oauth_providers, name="oauth-providers"),
    path("health/", views.health_check, name="health-check"),
    path("weekends/", views.list_weekends, name="weekend-list"),
    path("weekends/<int:weekend_id>/score/", views.score_weekend, name="weekend-score"),
    path("drivers/", views.list_drivers, name="driver-list"),
    path("constructors/", views.list_constructors, name="constructor-list"),
    path("predictions/preview-score/", views.preview_score, name="preview-score"),
    path("predictions/weekly/", views.weekly_predictions, name="weekly-predictions"),
    path("predictions/yearly/", views.yearly_predictions, name="yearly-predictions"),
    path("leaderboard/", views.leaderboard, name="leaderboard"),
    path("profile/<str:handle>/", views.profile_detail, name="profile-detail"),
    path("sync/openf1/", views.sync_openf1, name="sync-openf1"),
]
