from django.contrib import admin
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

admin.site.register(Constructor)
admin.site.register(Driver)
admin.site.register(Track)
admin.site.register(RaceWeekend)
admin.site.register(PredictorProfile)
admin.site.register(WeeklyPrediction)
admin.site.register(YearlyPrediction)
admin.site.register(LeaderboardGroup)
