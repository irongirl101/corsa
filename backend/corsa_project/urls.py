from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def api_root(request):
    return JsonResponse(
        {
            "service": "Corsa F1 API",
            "frontend_url": "http://localhost:5173",
            "endpoints": {
                "health": "/api/health/",
                "weekends": "/api/weekends/",
                "drivers": "/api/drivers/",
                "constructors": "/api/constructors/",
                "weekly_predictions": "/api/predictions/weekly/",
                "yearly_predictions": "/api/predictions/yearly/",
                "leaderboard": "/api/leaderboard/",
                "admin": "/admin/",
            },
        }
    )


urlpatterns = [
    path("", api_root, name="api-root"),
    path("admin/", admin.site.urls),
    path("accounts/", include("allauth.urls")),
    path("api/", include("predictions.urls")),
]
