from django.contrib import admin

from .models import Category, Product, ProductReview, SpecialOffer


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "display_order")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "price", "stock", "sales_count", "is_featured", "is_active")
    list_filter = ("category", "is_featured", "is_bestseller", "is_active")
    search_fields = ("name", "brand", "sku")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(ProductReview)
class ProductReviewAdmin(admin.ModelAdmin):
    list_display = ("product", "user", "rating", "created_at")
    list_filter = ("rating",)


@admin.register(SpecialOffer)
class SpecialOfferAdmin(admin.ModelAdmin):
    list_display = ("title", "promo_code", "discount_percent", "offer_type", "is_active")
