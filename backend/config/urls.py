from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from django.http import JsonResponse


def api_health(request):
    return JsonResponse({"status": "ok", "service": "AuraBuy API"})


urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/health/", api_health, name="api-health"),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("products.urls")),
    path("api/", include("restaurants.urls")),
    path("api/cart/", include("cart.urls")),
    path("api/orders/", include("orders.urls")),
    path("api/admin-dashboard/", include("orders.admin_urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
