from rest_framework import serializers

from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            "id",
            "item_type",
            "product",
            "menu_item",
            "item_name",
            "item_image",
            "unit_price",
            "quantity",
            "line_total",
        ]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    user_email = serializers.CharField(source="user.email", read_only=True)
    user_name = serializers.CharField(source="user.display_name", read_only=True)
    restaurant_name = serializers.CharField(source="restaurant.name", read_only=True, default=None)
    status_display = serializers.SerializerMethodField()
    payment_method_display = serializers.CharField(
        source="get_payment_method_display", read_only=True
    )

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "user",
            "user_email",
            "user_name",
            "order_type",
            "restaurant",
            "restaurant_name",
            "status",
            "status_display",
            "payment_method",
            "payment_method_display",
            "subtotal",
            "delivery_fee",
            "discount_amount",
            "promo_code",
            "total_amount",
            "full_name",
            "phone",
            "street_address",
            "city",
            "state",
            "postal_code",
            "notes",
            "items",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields

    def get_status_display(self, obj):
        if obj.status == "preparing":
            return "Preparing" if obj.order_type == "food" else "Processing"
        if obj.status == "shipped":
            return "Out for Delivery" if obj.order_type == "food" else "Shipped"
        return obj.get_status_display()


class CreateOrderSerializer(serializers.Serializer):
    order_type = serializers.ChoiceField(choices=["product", "food"])
    full_name = serializers.CharField(max_length=150)
    phone = serializers.CharField(max_length=25)
    street_address = serializers.CharField(max_length=255)
    city = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100)
    postal_code = serializers.CharField(max_length=20)
    notes = serializers.CharField(required=False, allow_blank=True, default="")
    promo_code = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_phone(self, value):
        digits = "".join(ch for ch in value if ch.isdigit())
        if len(digits) < 7:
            raise serializers.ValidationError("Please enter a valid phone number.")
        return value.strip()


class UpdateOrderStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=[c[0] for c in Order.STATUS_CHOICES])
