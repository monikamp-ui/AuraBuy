from django.contrib import admin

from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("item_name", "unit_price", "quantity", "line_total")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "user", "order_type", "status", "total_amount", "created_at")
    list_filter = ("order_type", "status", "created_at")
    search_fields = ("order_number", "user__email", "full_name")
    inlines = [OrderItemInline]
