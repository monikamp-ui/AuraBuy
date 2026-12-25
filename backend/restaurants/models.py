from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models
from django.utils.text import slugify


class Restaurant(models.Model):
    name = models.CharField(max_length=180)
    slug = models.SlugField(max_length=200, unique=True, blank=True)
    cuisine_type = models.CharField(max_length=100)
    description = models.TextField()
    image_url = models.URLField(max_length=600)
    banner_url = models.URLField(max_length=600, blank=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=4.50)
    review_count = models.PositiveIntegerField(default=120)
    delivery_time_min = models.PositiveSmallIntegerField(default=25)
    delivery_time_max = models.PositiveSmallIntegerField(default=40)
    delivery_fee = models.DecimalField(max_digits=6, decimal_places=2, default=2.99)
    min_order = models.DecimalField(max_digits=8, decimal_places=2, default=10.00)
    address = models.CharField(max_length=255, blank=True)
    city = models.CharField(max_length=100, default="Downtown")
    opening_hours = models.CharField(max_length=100, default="10:00 AM - 11:00 PM")
    is_featured = models.BooleanField(default=False)
    is_open = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "aurabuy_restaurants"
        ordering = ["-is_featured", "-rating", "name"]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name)
            slug = base
            i = 1
            while Restaurant.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{i}"
                i += 1
            self.slug = slug
        if not self.banner_url:
            self.banner_url = self.image_url
        super().save(*args, **kwargs)


class MenuItem(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name="menu_items")
    name = models.CharField(max_length=180)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=100, default="Mains")
    price = models.DecimalField(max_digits=8, decimal_places=2, validators=[MinValueValidator(Decimal("0.00"))])
    image_url = models.URLField(max_length=600)
    is_available = models.BooleanField(default=True)
    is_veg = models.BooleanField(default=False)
    is_popular = models.BooleanField(default=False)
    prep_time = models.PositiveSmallIntegerField(default=15)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "aurabuy_menu_items"
        ordering = ["-is_popular", "category", "name"]

    def __str__(self):
        return f"{self.name} ({self.restaurant.name})"
