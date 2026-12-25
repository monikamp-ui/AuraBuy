from django.urls import path

from .views import (
    AdminOrderListView,
    AdminUpdateOrderStatusView,
    CancelOrderView,
    MyOrderListView,
    OrderDetailView,
    PlaceOrderView,
)

urlpatterns = [
    path("", MyOrderListView.as_view(), name="my-orders"),
    path("place/", PlaceOrderView.as_view(), name="place-order"),
    path("all/", AdminOrderListView.as_view(), name="admin-orders"),
    path("<int:order_id>/status/", AdminUpdateOrderStatusView.as_view(), name="admin-order-status"),
    path("<int:order_id>/cancel/", CancelOrderView.as_view(), name="cancel-order"),
    path("<str:order_id>/", OrderDetailView.as_view(), name="order-detail"),
]
