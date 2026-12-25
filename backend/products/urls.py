from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    CategoryViewSet,
    FeaturedReviewsView,
    ProductViewSet,
    SpecialOfferListView,
    ValidatePromoCodeView,
)

router = DefaultRouter()
router.register("categories", CategoryViewSet, basename="category")
router.register("products", ProductViewSet, basename="product")

urlpatterns = [
    path("offers/", SpecialOfferListView.as_view(), name="special-offers"),
    path("offers/validate/", ValidatePromoCodeView.as_view(), name="validate-offer"),
    path("reviews/featured/", FeaturedReviewsView.as_view(), name="featured-reviews"),
    path("", include(router.urls)),
]
