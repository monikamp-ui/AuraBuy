import random
import string
from django.conf import settings
from django.db import models
from django.utils import timezone

from products.models import Product
from restaurants.models import MenuItem, Restaurant


def generate_order_number():
    year = timezone.now().year
    rand = "".join(random.choices(string.digits, k=5))
    return f"AB-{year}-{rand}"


class Order(models.Model):
    ORDER_TYPE_CHOICES = [
        ("product", "Shopping"),
        ("food", "Food Delivery"),
    ]

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("preparing", "Preparing / Processing"),
        ("shipped", "Shipped / Out for Delivery"),
        ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
    ]

    PAYMENT_CHOICES = [
        ("cod", "Cash on Delivery / Pay on Delivery"),
    ]

    order_number = models.CharField(max_length=32, unique=True, blank=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="orders"
    )
    order_type = models.CharField(max_length=20, choices=ORDER_TYPE_CHOICES, default="product")
    restaurant = models.ForeignKey(
        Restaurant, on_delete=models.SET_NULL, null=True, blank=True, related_name="orders"
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    payment_method = models.CharField(max_length=20, choices=PAYMENT_CHOICES, default="cod")

    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    delivery_fee = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    promo_code = models.CharField(max_length=40, blank=True)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)

    full_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=25)
    street_address = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    postal_code = models.CharField(max_length=20)
    notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "aurabuy_orders"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.order_number} ({self.user.email})"

    def save(self, *args, **kwargs):
        if not self.order_number:
            candidate = generate_order_number()
            while Order.objects.filter(order_number=candidate).exists():
                candidate = generate_order_number()
            self.order_number = candidate
        super().save(*args, **kwargs)


class OrderItem(models.Model):
    ITEM_TYPE_CHOICES = [
        ("product", "Product"),
        ("menu_item", "Menu Item"),
    ]

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    item_type = models.CharField(max_length=20, choices=ITEM_TYPE_CHOICES)
    product = models.ForeignKey(
        Product, on_delete=models.SET_NULL, null=True, blank=True, related_name="order_items"
    )
    menu_item = models.ForeignKey(
        MenuItem, on_delete=models.SET_NULL, null=True, blank=True, related_name="order_items"
    )
    item_name = models.CharField(max_length=200)
    item_image = models.URLField(max_length=600, blank=True)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField()
    line_total = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        db_table = "aurabuy_order_items"

    def __str__(self):
        return f"{self.item_name} x {self.quantity} ({self.order.order_number})"
