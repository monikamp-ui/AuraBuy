from decimal import Decimal

from rest_framework import serializers

from .models import CartItem

FREE_SHIPPING_THRESHOLD = Decimal("75.00")
STANDARD_SHIPPING_FEE = Decimal("5.99")


class CartItemSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()
    unit_price = serializers.SerializerMethodField()
    line_total = serializers.SerializerMethodField()
    slug = serializers.SerializerMethodField()
    stock = serializers.SerializerMethodField()
    is_available = serializers.SerializerMethodField()
    category_label = serializers.SerializerMethodField()
    restaurant_id = serializers.SerializerMethodField()
    restaurant_name = serializers.SerializerMethodField()
    restaurant_slug = serializers.SerializerMethodField()
    is_veg = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = [
            "id",
            "item_type",
            "product",
            "menu_item",
            "quantity",
            "name",
            "image_url",
            "unit_price",
            "line_total",
            "slug",
            "stock",
            "is_available",
            "category_label",
            "restaurant_id",
            "restaurant_name",
            "restaurant_slug",
            "is_veg",
            "added_at",
        ]

    def get_name(self, obj):
        if obj.item_type == "product" and obj.product:
            return obj.product.name
        if obj.menu_item:
            return obj.menu_item.name
        return ""

    def get_image_url(self, obj):
        if obj.item_type == "product" and obj.product:
            return obj.product.image_url
        if obj.menu_item:
            return obj.menu_item.image_url
        return ""

    def get_unit_price(self, obj):
        return f"{obj.unit_price:.2f}"

    def get_line_total(self, obj):
        return f"{obj.line_total:.2f}"

    def get_slug(self, obj):
        if obj.item_type == "product" and obj.product:
            return obj.product.slug
        if obj.menu_item:
            return obj.menu_item.restaurant.slug
        return ""

    def get_stock(self, obj):
        if obj.item_type == "product" and obj.product:
            return obj.product.stock
        return 99

    def get_is_available(self, obj):
        if obj.item_type == "product" and obj.product:
            return obj.product.is_active and obj.product.stock > 0
        if obj.menu_item:
            return obj.menu_item.is_available and obj.menu_item.restaurant.is_open
        return False

    def get_category_label(self, obj):
        if obj.item_type == "product" and obj.product:
            return obj.product.category.name
        if obj.menu_item:
            return obj.menu_item.category
        return ""

    def get_restaurant_id(self, obj):
        if obj.menu_item:
            return obj.menu_item.restaurant_id
        return None

    def get_restaurant_name(self, obj):
        if obj.menu_item:
            return obj.menu_item.restaurant.name
        return None

    def get_restaurant_slug(self, obj):
        if obj.menu_item:
            return obj.menu_item.restaurant.slug
        return None

    def get_is_veg(self, obj):
        if obj.menu_item:
            return obj.menu_item.is_veg
        return None


def serialize_cart(cart):
    items = list(
        cart.items.select_related(
            "product", "product__category", "menu_item", "menu_item__restaurant"
        ).order_by("added_at")
    )
    product_items = [i for i in items if i.item_type == "product" and i.product_id]
    food_items = [i for i in items if i.item_type == "menu_item" and i.menu_item_id]

    product_subtotal = sum((i.line_total for i in product_items), Decimal("0.00"))
    food_subtotal = sum((i.line_total for i in food_items), Decimal("0.00"))

    product_delivery_fee = (
        Decimal("0.00")
        if not product_items or product_subtotal >= FREE_SHIPPING_THRESHOLD
        else STANDARD_SHIPPING_FEE
    )

    food_restaurant = None
    food_delivery_fee = Decimal("0.00")
    if food_items:
        rest = food_items[0].menu_item.restaurant
        food_restaurant = {
            "id": rest.id,
            "name": rest.name,
            "slug": rest.slug,
            "cuisine_type": rest.cuisine_type,
            "image_url": rest.image_url,
            "delivery_fee": f"{rest.delivery_fee:.2f}",
            "min_order": f"{rest.min_order:.2f}",
            "delivery_time_label": f"{rest.delivery_time_min}-{rest.delivery_time_max} min",
            "is_open": rest.is_open,
        }
        food_delivery_fee = rest.delivery_fee

    product_count = sum(i.quantity for i in product_items)
    food_count = sum(i.quantity for i in food_items)

    return {
        "id": cart.id,
        "product_items": CartItemSerializer(product_items, many=True).data,
        "food_items": CartItemSerializer(food_items, many=True).data,
        "product_count": product_count,
        "food_count": food_count,
        "total_count": product_count + food_count,
        "product_subtotal": f"{product_subtotal:.2f}",
        "product_delivery_fee": f"{product_delivery_fee:.2f}",
        "product_total": f"{(product_subtotal + product_delivery_fee):.2f}",
        "free_shipping_threshold": f"{FREE_SHIPPING_THRESHOLD:.2f}",
        "food_subtotal": f"{food_subtotal:.2f}",
        "food_delivery_fee": f"{food_delivery_fee:.2f}",
        "food_total": f"{(food_subtotal + food_delivery_fee):.2f}",
        "food_restaurant": food_restaurant,
    }
