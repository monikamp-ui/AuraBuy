from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from products.models import Product
from restaurants.models import MenuItem

from .models import Cart, CartItem
from .serializers import serialize_cart


def _get_or_create_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    return cart


class CartView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        cart = _get_or_create_cart(request.user)
        return Response(serialize_cart(cart))


class CartAddItemView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        cart = _get_or_create_cart(request.user)
        item_type = request.data.get("item_type")
        try:
            quantity = int(request.data.get("quantity", 1))
        except (TypeError, ValueError):
            return Response({"detail": "Quantity must be a valid number."}, status=status.HTTP_400_BAD_REQUEST)

        if quantity < 1:
            return Response({"detail": "Quantity must be at least 1."}, status=status.HTTP_400_BAD_REQUEST)

        if item_type == "product":
            product_id = request.data.get("product_id")
            if not product_id:
                return Response({"detail": "product_id is required."}, status=status.HTTP_400_BAD_REQUEST)
            product = get_object_or_404(Product, pk=product_id, is_active=True)

            if product.stock <= 0:
                return Response(
                    {"detail": f"'{product.name}' is currently out of stock."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            existing = CartItem.objects.filter(
                cart=cart, item_type="product", product=product
            ).first()
            new_qty = (existing.quantity + quantity) if existing else quantity

            if new_qty > product.stock:
                return Response(
                    {
                        "detail": f"Only {product.stock} unit(s) of '{product.name}' available in stock."
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if existing:
                existing.quantity = new_qty
                existing.save(update_fields=["quantity", "updated_at"])
            else:
                CartItem.objects.create(
                    cart=cart, item_type="product", product=product, quantity=new_qty
                )

            return Response(serialize_cart(cart), status=status.HTTP_200_OK)

        if item_type == "menu_item":
            menu_item_id = request.data.get("menu_item_id")
            replace_restaurant = bool(request.data.get("replace_restaurant", False))
            if not menu_item_id:
                return Response({"detail": "menu_item_id is required."}, status=status.HTTP_400_BAD_REQUEST)
            menu_item = get_object_or_404(
                MenuItem.objects.select_related("restaurant"), pk=menu_item_id
            )

            if not menu_item.restaurant.is_open:
                return Response(
                    {"detail": f"'{menu_item.restaurant.name}' is currently closed."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if not menu_item.is_available:
                return Response(
                    {"detail": f"'{menu_item.name}' is currently unavailable."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            existing_food = (
                CartItem.objects.filter(cart=cart, item_type="menu_item")
                .select_related("menu_item__restaurant")
                .first()
            )
            if existing_food and existing_food.menu_item.restaurant_id != menu_item.restaurant_id:
                if not replace_restaurant:
                    return Response(
                        {
                            "code": "different_restaurant",
                            "detail": (
                                f"Your food bag already has items from {existing_food.menu_item.restaurant.name}. "
                                f"Replace them with items from {menu_item.restaurant.name}?"
                            ),
                            "current_restaurant": existing_food.menu_item.restaurant.name,
                            "new_restaurant": menu_item.restaurant.name,
                        },
                        status=status.HTTP_409_CONFLICT,
                    )
                CartItem.objects.filter(cart=cart, item_type="menu_item").delete()

            existing = CartItem.objects.filter(
                cart=cart, item_type="menu_item", menu_item=menu_item
            ).first()
            if existing:
                existing.quantity = min(existing.quantity + quantity, 30)
                existing.save(update_fields=["quantity", "updated_at"])
            else:
                CartItem.objects.create(
                    cart=cart,
                    item_type="menu_item",
                    menu_item=menu_item,
                    quantity=min(quantity, 30),
                )

            return Response(serialize_cart(cart), status=status.HTTP_200_OK)

        return Response(
            {"detail": "item_type must be 'product' or 'menu_item'."},
            status=status.HTTP_400_BAD_REQUEST,
        )


class CartItemDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, item_id):
        cart = _get_or_create_cart(request.user)
        item = get_object_or_404(CartItem, pk=item_id, cart=cart)

        try:
            quantity = int(request.data.get("quantity", 0))
        except (TypeError, ValueError):
            return Response({"detail": "Invalid quantity."}, status=status.HTTP_400_BAD_REQUEST)

        if quantity <= 0:
            item.delete()
            return Response(serialize_cart(cart))

        if item.item_type == "product" and item.product:
            if quantity > item.product.stock:
                return Response(
                    {"detail": f"Only {item.product.stock} unit(s) available in stock."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        else:
            quantity = min(quantity, 30)

        item.quantity = quantity
        item.save(update_fields=["quantity", "updated_at"])
        return Response(serialize_cart(cart))

    def delete(self, request, item_id):
        cart = _get_or_create_cart(request.user)
        item = get_object_or_404(CartItem, pk=item_id, cart=cart)
        item.delete()
        return Response(serialize_cart(cart))


class CartClearView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        cart = _get_or_create_cart(request.user)
        clear_type = request.data.get("item_type", "all")
        if clear_type == "product":
            cart.items.filter(item_type="product").delete()
        elif clear_type == "menu_item" or clear_type == "food":
            cart.items.filter(item_type="menu_item").delete()
        else:
            cart.items.all().delete()
        return Response(serialize_cart(cart))
