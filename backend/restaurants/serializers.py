from rest_framework import serializers

from .models import MenuItem, Restaurant


class MenuItemSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source="restaurant.name", read_only=True)
    restaurant_slug = serializers.CharField(source="restaurant.slug", read_only=True)

    class Meta:
        model = MenuItem
        fields = [
            "id",
            "restaurant",
            "restaurant_name",
            "restaurant_slug",
            "name",
            "description",
            "category",
            "price",
            "image_url",
            "is_available",
            "is_veg",
            "is_popular",
            "prep_time",
            "created_at",
        ]
        read_only_fields = ["id", "restaurant_name", "restaurant_slug", "created_at"]


class RestaurantListSerializer(serializers.ModelSerializer):
    menu_count = serializers.IntegerField(read_only=True, default=0)
    delivery_time_label = serializers.SerializerMethodField()

    class Meta:
        model = Restaurant
        fields = [
            "id",
            "name",
            "slug",
            "cuisine_type",
            "description",
            "image_url",
            "banner_url",
            "rating",
            "review_count",
            "delivery_time_min",
            "delivery_time_max",
            "delivery_time_label",
            "delivery_fee",
            "min_order",
            "address",
            "city",
            "opening_hours",
            "is_featured",
            "is_open",
            "menu_count",
        ]

    def get_delivery_time_label(self, obj):
        return f"{obj.delivery_time_min}-{obj.delivery_time_max} min"


class RestaurantDetailSerializer(RestaurantListSerializer):
    menu_items = MenuItemSerializer(many=True, read_only=True)

    class Meta(RestaurantListSerializer.Meta):
        fields = RestaurantListSerializer.Meta.fields + ["menu_items"]
