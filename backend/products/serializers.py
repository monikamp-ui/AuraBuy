from rest_framework import serializers

from .models import Category, Product, ProductReview, SpecialOffer


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description", "image_url", "display_order", "product_count"]
        read_only_fields = ["id", "product_count"]


class ProductReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.display_name", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = ProductReview
        fields = ["id", "product", "product_name", "user_name", "rating", "title", "comment", "created_at"]
        read_only_fields = ["id", "user_name", "product_name", "created_at"]


class ProductListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    discount_percent = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "category",
            "category_name",
            "category_slug",
            "name",
            "slug",
            "brand",
            "sku",
            "short_description",
            "price",
            "compare_at_price",
            "discount_percent",
            "stock",
            "image_url",
            "rating",
            "review_count",
            "sales_count",
            "is_featured",
            "is_bestseller",
            "is_active",
            "created_at",
        ]

    def get_discount_percent(self, obj):
        if obj.compare_at_price and obj.compare_at_price > obj.price:
            return int(round(((obj.compare_at_price - obj.price) / obj.compare_at_price) * 100))
        return 0


class ProductDetailSerializer(ProductListSerializer):
    reviews = ProductReviewSerializer(many=True, read_only=True)

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + ["description", "updated_at", "reviews"]


class ProductWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = [
            "id",
            "category",
            "name",
            "slug",
            "brand",
            "sku",
            "short_description",
            "description",
            "price",
            "compare_at_price",
            "stock",
            "image_url",
            "is_featured",
            "is_bestseller",
            "is_active",
        ]
        read_only_fields = ["id"]

    def validate(self, attrs):
        price = attrs.get("price", getattr(self.instance, "price", None))
        compare = attrs.get("compare_at_price", getattr(self.instance, "compare_at_price", None))
        if compare is not None and price is not None and compare < price:
            raise serializers.ValidationError(
                {"compare_at_price": "Original price must be greater than or equal to sale price."}
            )
        return attrs


class SpecialOfferSerializer(serializers.ModelSerializer):
    class Meta:
        model = SpecialOffer
        fields = [
            "id",
            "title",
            "subtitle",
            "badge",
            "promo_code",
            "discount_percent",
            "min_order",
            "max_discount",
            "image_url",
            "offer_type",
            "cta_label",
            "cta_link",
            "is_active",
            "display_order",
        ]
