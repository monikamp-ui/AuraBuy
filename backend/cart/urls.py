from django.urls import path

from .views import CartAddItemView, CartClearView, CartItemDetailView, CartView

urlpatterns = [
    path("", CartView.as_view(), name="cart-detail"),
    path("add/", CartAddItemView.as_view(), name="cart-add"),
    path("items/<int:item_id>/", CartItemDetailView.as_view(), name="cart-item-detail"),
    path("clear/", CartClearView.as_view(), name="cart-clear"),
]
