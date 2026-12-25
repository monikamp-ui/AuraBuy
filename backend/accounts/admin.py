from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import Address, User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("email", "username", "full_name", "is_staff", "is_active", "created_at")
    search_fields = ("email", "username", "full_name")
    ordering = ("-created_at",)
    fieldsets = BaseUserAdmin.fieldsets + (
        ("AuraBuy Profile", {"fields": ("full_name", "phone", "avatar_url")}),
    )


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = ("user", "label", "recipient_name", "city", "is_default")
    list_filter = ("label", "is_default", "city")
