from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Count, F, Q, Sum
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from cart.models import Cart
from cart.serializers import FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE
from products.models import Product, SpecialOffer
from restaurants.models import MenuItem, Restaurant

from .models import Order, OrderItem
from .serializers import (
    CreateOrderSerializer,
    OrderSerializer,
    UpdateOrderStatusSerializer,
)

User = get_user_model()


def _restore_product_stock(order):
    if order.order_type != "product":
        return
    for item in order.items.select_related("product"):
        if item.product_id:
            Product.objects.filter(pk=item.product_id).update(
                stock=F("stock") + item.quantity,
                sales_count=F("sales_count") - item.quantity,
            )


class MyOrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        qs = (
            Order.objects.filter(user=self.request.user)
            .select_related("restaurant", "user")
            .prefetch_related("items")
        )
        order_type = self.request.query_params.get("order_type")
        if order_type in ("product", "food"):
            qs = qs.filter(order_type=order_type)
        order_status = self.request.query_params.get("status")
        if order_status and order_status != "all":
            qs = qs.filter(status=order_status)
        return qs


class OrderDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, order_id):
        if str(order_id).isdigit():
            order = get_object_or_404(
                Order.objects.select_related("restaurant", "user").prefetch_related("items"),
                pk=int(order_id),
            )
        else:
            order = get_object_or_404(
                Order.objects.select_related("restaurant", "user").prefetch_related("items"),
                order_number=order_id,
            )
        if order.user_id != request.user.id and not request.user.is_staff:
            return Response({"detail": "Not authorized to view this order."}, status=status.HTTP_403_FORBIDDEN)
        return Response(OrderSerializer(order).data)


class PlaceOrderView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        serializer = CreateOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        order_type = data["order_type"]

        cart, _ = Cart.objects.get_or_create(user=request.user)
        item_type_key = "product" if order_type == "product" else "menu_item"
        cart_items = list(
            cart.items.filter(item_type=item_type_key).select_related(
                "product", "menu_item", "menu_item__restaurant"
            )
        )

        if not cart_items:
            label = "shopping" if order_type == "product" else "food order"
            return Response(
                {"detail": f"Your {label} cart is empty."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        subtotal = Decimal("0.00")
        order_items_to_create = []
        restaurant = None
        delivery_fee = Decimal("0.00")

        if order_type == "product":
            product_ids = [ci.product_id for ci in cart_items if ci.product_id]
            locked_products = {
                p.id: p
                for p in Product.objects.select_for_update().filter(id__in=product_ids)
            }
            for ci in cart_items:
                product = locked_products.get(ci.product_id)
                if not product or not product.is_active:
                    return Response(
                        {"detail": "One of the products in your cart is no longer available."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if ci.quantity > product.stock:
                    return Response(
                        {
                            "detail": f"Insufficient stock for '{product.name}'. Only {product.stock} left."
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                line_total = product.price * ci.quantity
                subtotal += line_total
                order_items_to_create.append(
                    {
                        "item_type": "product",
                        "product": product,
                        "menu_item": None,
                        "item_name": product.name,
                        "item_image": product.image_url,
                        "unit_price": product.price,
                        "quantity": ci.quantity,
                        "line_total": line_total,
                    }
                )
            delivery_fee = (
                Decimal("0.00")
                if subtotal >= FREE_SHIPPING_THRESHOLD
                else STANDARD_SHIPPING_FEE
            )
        else:
            restaurant = cart_items[0].menu_item.restaurant
            if not restaurant.is_open:
                return Response(
                    {"detail": f"'{restaurant.name}' is currently closed."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            for ci in cart_items:
                mi = ci.menu_item
                if not mi or not mi.is_available:
                    return Response(
                        {"detail": f"'{mi.name if mi else 'Menu item'}' is currently unavailable."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if mi.restaurant_id != restaurant.id:
                    return Response(
                        {"detail": "Food orders must be from a single restaurant."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                line_total = mi.price * ci.quantity
                subtotal += line_total
                order_items_to_create.append(
                    {
                        "item_type": "menu_item",
                        "product": None,
                        "menu_item": mi,
                        "item_name": mi.name,
                        "item_image": mi.image_url,
                        "unit_price": mi.price,
                        "quantity": ci.quantity,
                        "line_total": line_total,
                    }
                )
            if subtotal < restaurant.min_order:
                return Response(
                    {
                        "detail": (
                            f"Minimum order for {restaurant.name} is ${restaurant.min_order:.2f}. "
                            f"Your subtotal is ${subtotal:.2f}."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            delivery_fee = restaurant.delivery_fee

        # Apply optional promo code
        discount_amount = Decimal("0.00")
        applied_code = ""
        promo_code = data.get("promo_code", "").strip().upper()
        if promo_code:
            offer = SpecialOffer.objects.filter(
                promo_code__iexact=promo_code, is_active=True
            ).first()
            if offer and (offer.offer_type == "all" or offer.offer_type == order_type):
                if subtotal >= offer.min_order:
                    discount_amount = (
                        subtotal * Decimal(offer.discount_percent) / Decimal("100")
                    ).quantize(Decimal("0.01"))
                    if offer.max_discount is not None:
                        discount_amount = min(discount_amount, offer.max_discount)
                    applied_code = offer.promo_code

        total_amount = max(subtotal - discount_amount + delivery_fee, Decimal("0.00"))

        order = Order.objects.create(
            user=request.user,
            order_type=order_type,
            restaurant=restaurant,
            status="pending",
            payment_method="cod",
            subtotal=subtotal,
            delivery_fee=delivery_fee,
            discount_amount=discount_amount,
            promo_code=applied_code,
            total_amount=total_amount,
            full_name=data["full_name"].strip(),
            phone=data["phone"].strip(),
            street_address=data["street_address"].strip(),
            city=data["city"].strip(),
            state=data["state"].strip(),
            postal_code=data["postal_code"].strip(),
            notes=data.get("notes", "").strip(),
        )

        OrderItem.objects.bulk_create(
            [OrderItem(order=order, **item_data) for item_data in order_items_to_create]
        )

        if order_type == "product":
            for item_data in order_items_to_create:
                p = item_data["product"]
                Product.objects.filter(pk=p.id).update(
                    stock=F("stock") - item_data["quantity"],
                    sales_count=F("sales_count") + item_data["quantity"],
                )

        # Clear only the checked-out slice from MySQL cart
        cart.items.filter(item_type=item_type_key).delete()

        order = Order.objects.select_related("restaurant", "user").prefetch_related("items").get(pk=order.pk)
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class CancelOrderView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, order_id):
        order = get_object_or_404(Order.objects.select_for_update(), pk=order_id)
        if order.user_id != request.user.id and not request.user.is_staff:
            return Response({"detail": "Not authorized."}, status=status.HTTP_403_FORBIDDEN)
        if order.status not in ("pending", "confirmed"):
            return Response(
                {"detail": "Only pending or confirmed orders can be cancelled."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        order.status = "cancelled"
        order.save(update_fields=["status", "updated_at"])
        _restore_product_stock(order)
        return Response(OrderSerializer(order).data)


class AdminOrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAdminUser]
    pagination_class = None

    def get_queryset(self):
        qs = Order.objects.select_related("restaurant", "user").prefetch_related("items")
        order_status = self.request.query_params.get("status")
        if order_status and order_status != "all":
            qs = qs.filter(status=order_status)
        order_type = self.request.query_params.get("order_type")
        if order_type in ("product", "food"):
            qs = qs.filter(order_type=order_type)
        return qs


class AdminUpdateOrderStatusView(APIView):
    permission_classes = [permissions.IsAdminUser]

    @transaction.atomic
    def patch(self, request, order_id):
        order = get_object_or_404(Order.objects.select_for_update(), pk=order_id)
        serializer = UpdateOrderStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        new_status = serializer.validated_data["status"]
        old_status = order.status

        if old_status != "cancelled" and new_status == "cancelled":
            _restore_product_stock(order)

        order.status = new_status
        order.save(update_fields=["status", "updated_at"])
        order = Order.objects.select_related("restaurant", "user").prefetch_related("items").get(pk=order.pk)
        return Response(OrderSerializer(order).data)


class AdminDashboardStatsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        active_orders = Order.objects.exclude(status="cancelled")
        total_revenue = active_orders.aggregate(s=Sum("total_amount"))["s"] or Decimal("0.00")
        product_revenue = (
            active_orders.filter(order_type="product").aggregate(s=Sum("total_amount"))["s"]
            or Decimal("0.00")
        )
        food_revenue = (
            active_orders.filter(order_type="food").aggregate(s=Sum("total_amount"))["s"]
            or Decimal("0.00")
        )

        status_counts = {
            row["status"]: row["count"]
            for row in Order.objects.values("status").annotate(count=Count("id"))
        }

        low_stock_products = list(
            Product.objects.filter(stock__lte=10, is_active=True)
            .select_related("category")
            .order_by("stock")
            .values("id", "name", "slug", "stock", "price", "category__name")[:8]
        )

        top_products = list(
            Product.objects.filter(is_active=True)
            .order_by("-sales_count")
            .values("id", "name", "slug", "sales_count", "price", "stock", "image_url")[:5]
        )

        recent_orders = OrderSerializer(
            Order.objects.select_related("restaurant", "user").prefetch_related("items")[:6],
            many=True,
        ).data

        return Response(
            {
                "total_users": User.objects.count(),
                "total_products": Product.objects.count(),
                "total_restaurants": Restaurant.objects.count(),
                "total_menu_items": MenuItem.objects.count(),
                "total_orders": Order.objects.count(),
                "total_revenue": f"{total_revenue:.2f}",
                "product_revenue": f"{product_revenue:.2f}",
                "food_revenue": f"{food_revenue:.2f}",
                "product_orders_count": Order.objects.filter(order_type="product").count(),
                "food_orders_count": Order.objects.filter(order_type="food").count(),
                "orders_by_status": status_counts,
                "low_stock_products": low_stock_products,
                "top_products": top_products,
                "recent_orders": recent_orders,
            }
        )
