from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from products.models import Product
from restaurants.models import MenuItem


class Cart(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="cart"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "aurabuy_carts"

    def __str__(self):
        return f"Cart ({self.user.email})"


class CartItem(models.Model):
    ITEM_TYPE_CHOICES = [
        ("product", "Product"),
        ("menu_item", "Menu Item"),
    ]

    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    item_type = models.CharField(max_length=20, choices=ITEM_TYPE_CHOICES)
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, null=True, blank=True, related_name="cart_items"
    )
    menu_item = models.ForeignKey(
        MenuItem, on_delete=models.CASCADE, null=True, blank=True, related_name="cart_items"
    )
    quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])
    added_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "aurabuy_cart_items"
        ordering = ["added_at"]

    def __str__(self):
        name = self.product.name if self.item_type == "product" and self.product else (
            self.menu_item.name if self.menu_item else "Unknown"
        )
        return f"{name} x {self.quantity}"

    @property
    def unit_price(self):
        if self.item_type == "product" and self.product:
            return self.product.price
        if self.item_type == "menu_item" and self.menu_item:
            return self.menu_item.price
        return 0

    @property
    def line_total(self):
        return self.unit_price * self.quantity
