from django.contrib import admin

from .models import MenuItem, Restaurant


@admin.register(Restaurant)
class RestaurantAdmin(admin.ModelAdmin):
    list_display = ("name", "cuisine_type", "rating", "delivery_fee", "is_featured", "is_open")
    list_filter = ("cuisine_type", "is_featured", "is_open")
    search_fields = ("name", "cuisine_type")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(MenuItem)
class MenuItemAdmin(admin.ModelAdmin):
    list_display = ("name", "restaurant", "category", "price", "is_available", "is_veg")
    list_filter = ("restaurant", "category", "is_available", "is_veg")
    search_fields = ("name",)
