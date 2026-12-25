from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import CuisineListView, MenuItemViewSet, RestaurantViewSet

router = DefaultRouter()
router.register("restaurants", RestaurantViewSet, basename="restaurant")
router.register("menu-items", MenuItemViewSet, basename="menu-item")

urlpatterns = [
    path("restaurants/cuisines/", CuisineListView.as_view(), name="restaurant-cuisines"),
    path("", include(router.urls)),
]
