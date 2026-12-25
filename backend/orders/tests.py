from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management import call_command
from rest_framework import status
from rest_framework.test import APITestCase

from orders.models import Order
from products.models import Category, Product, SpecialOffer
from restaurants.models import MenuItem, Restaurant

User = get_user_model()


class AuraBuyEndToEndAPITests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        # Verify seed_aurabuy runs cleanly and populates realistic data
        call_command("seed_aurabuy")
        cls.admin = User.objects.get(email="admin@aurabuy.com")
        cls.customer = User.objects.get(email="maya@aurabuy.com")
        cls.other_user = User.objects.get(email="liam@aurabuy.com")
        cls.category = Category.objects.first()
        cls.product = Product.objects.filter(stock__gte=5).first()
        cls.restaurant = Restaurant.objects.filter(is_open=True).first()
        cls.other_restaurant = Restaurant.objects.exclude(pk=cls.restaurant.pk).filter(is_open=True).first()
        cls.menu_item = MenuItem.objects.filter(restaurant=cls.restaurant, is_available=True).first()
        cls.other_menu_item = MenuItem.objects.filter(restaurant=cls.other_restaurant, is_available=True).first()

    def _auth_headers(self, email, password):
        res = self.client.post("/api/auth/login/", {"email": email, "password": password}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        return {"HTTP_AUTHORIZATION": f"Bearer {res.data['access']}"}, res.data

    def test_seed_data_integrity(self):
        self.assertEqual(Category.objects.count(), 5)
        self.assertEqual(Product.objects.count(), 20)
        self.assertEqual(Restaurant.objects.count(), 6)
        self.assertGreaterEqual(MenuItem.objects.count(), 25)
        self.assertEqual(SpecialOffer.objects.count(), 3)
        self.assertGreaterEqual(Order.objects.count(), 4)

    def test_registration_login_profile_and_logout(self):
        reg = self.client.post(
            "/api/auth/register/",
            {
                "full_name": "Elena Vance",
                "username": "elena_vance",
                "email": "elena@example.com",
                "phone": "+1 555 111 2233",
                "password": "StrongPassword!99",
                "password_confirm": "StrongPassword!99",
            },
            format="json",
        )
        self.assertEqual(reg.status_code, status.HTTP_201_CREATED, reg.data)
        self.assertIn("access", reg.data)
        self.assertIn("refresh", reg.data)

        # Ensure password is hashed, never stored in plain text
        new_user = User.objects.get(email="elena@example.com")
        self.assertNotEqual(new_user.password, "StrongPassword!99")
        self.assertTrue(new_user.check_password("StrongPassword!99"))

        # Duplicate email rejected
        dup = self.client.post(
            "/api/auth/register/",
            {
                "full_name": "Elena 2",
                "username": "elena_two",
                "email": "elena@example.com",
                "password": "StrongPassword!99",
                "password_confirm": "StrongPassword!99",
            },
            format="json",
        )
        self.assertEqual(dup.status_code, status.HTTP_400_BAD_REQUEST)

        # Login with username works
        headers, tokens = self._auth_headers("elena_vance", "StrongPassword!99")

        # Profile update
        prof = self.client.patch(
            "/api/auth/profile/",
            {"full_name": "Elena R. Vance", "phone": "+1 555 999 0000"},
            format="json",
            **headers,
        )
        self.assertEqual(prof.status_code, status.HTTP_200_OK)
        self.assertEqual(prof.data["full_name"], "Elena R. Vance")

        # Add address
        addr = self.client.post(
            "/api/auth/addresses/",
            {
                "label": "Home",
                "recipient_name": "Elena Vance",
                "phone": "+1 555 999 0000",
                "street_address": "101 River Road",
                "city": "Austin",
                "state": "TX",
                "postal_code": "78701",
                "is_default": True,
            },
            format="json",
            **headers,
        )
        self.assertEqual(addr.status_code, status.HTTP_201_CREATED)

        # Logout blacklists refresh token
        logout = self.client.post(
            "/api/auth/logout/",
            {"refresh": tokens["refresh"]},
            format="json",
            **headers,
        )
        self.assertEqual(logout.status_code, status.HTTP_200_OK)
        refresh_after = self.client.post(
            "/api/auth/refresh/",
            {"refresh": tokens["refresh"]},
            format="json",
        )
        self.assertEqual(refresh_after.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_products_search_filter_sort_and_reviews(self):
        res = self.client.get("/api/products/?search=headphones")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        results = res.data["results"]
        self.assertGreaterEqual(len(results), 1)

        # Price sort ascending
        sorted_res = self.client.get("/api/products/?sort=price_asc")
        prices = [Decimal(p["price"]) for p in sorted_res.data["results"]]
        self.assertEqual(prices, sorted(prices))

        # Category & price range filter
        cat_res = self.client.get(f"/api/products/?category={self.category.slug}&min_price=10&max_price=500")
        self.assertEqual(cat_res.status_code, status.HTTP_200_OK)
        for p in cat_res.data["results"]:
            self.assertEqual(p["category_slug"], self.category.slug)

        # Submit review as authenticated customer
        headers, _ = self._auth_headers("maya@aurabuy.com", "Customer@1234")
        rev = self.client.post(
            f"/api/products/{self.product.slug}/reviews/",
            {"rating": 5, "title": "Fantastic!", "comment": "Well crafted and arrived swiftly."},
            format="json",
            **headers,
        )
        self.assertIn(rev.status_code, (status.HTTP_200_OK, status.HTTP_201_CREATED))

    def test_restaurants_browse_cuisine_and_menu(self):
        cuisines = self.client.get("/api/restaurants/cuisines/")
        self.assertEqual(cuisines.status_code, status.HTTP_200_OK)
        self.assertIn(self.restaurant.cuisine_type, cuisines.data)

        filtered = self.client.get(f"/api/restaurants/?cuisine={self.restaurant.cuisine_type}")
        self.assertEqual(filtered.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(filtered.data), 1)

        detail = self.client.get(f"/api/restaurants/{self.restaurant.slug}/")
        self.assertEqual(detail.status_code, status.HTTP_200_OK)
        self.assertGreater(len(detail.data["menu_items"]), 0)

    def test_cart_stock_guard_and_mixed_bag_isolation(self):
        headers, _ = self._auth_headers("maya@aurabuy.com", "Customer@1234")

        # Cannot add more than stock
        too_many = self.client.post(
            "/api/cart/add/",
            {
                "item_type": "product",
                "product_id": self.product.id,
                "quantity": self.product.stock + 5,
            },
            format="json",
            **headers,
        )
        self.assertEqual(too_many.status_code, status.HTTP_400_BAD_REQUEST)

        # Add valid product & food item from restaurant A
        add_p = self.client.post(
            "/api/cart/add/",
            {"item_type": "product", "product_id": self.product.id, "quantity": 2},
            format="json",
            **headers,
        )
        self.assertEqual(add_p.status_code, status.HTTP_200_OK)
        self.assertEqual(add_p.data["product_count"], 2)

        add_f = self.client.post(
            "/api/cart/add/",
            {"item_type": "menu_item", "menu_item_id": self.menu_item.id, "quantity": 2},
            format="json",
            **headers,
        )
        self.assertEqual(add_f.status_code, status.HTTP_200_OK)
        self.assertEqual(add_f.data["food_count"], 2)
        self.assertEqual(add_f.data["total_count"], 4)

        # Adding food from a DIFFERENT restaurant returns 409 conflict
        conflict = self.client.post(
            "/api/cart/add/",
            {"item_type": "menu_item", "menu_item_id": self.other_menu_item.id, "quantity": 1},
            format="json",
            **headers,
        )
        self.assertEqual(conflict.status_code, status.HTTP_409_CONFLICT)
        self.assertEqual(conflict.data["code"], "different_restaurant")

        # Confirming replace_restaurant swaps only the food bag, preserving product bag
        replaced = self.client.post(
            "/api/cart/add/",
            {
                "item_type": "menu_item",
                "menu_item_id": self.other_menu_item.id,
                "quantity": 1,
                "replace_restaurant": True,
            },
            format="json",
            **headers,
        )
        self.assertEqual(replaced.status_code, status.HTTP_200_OK)
        self.assertEqual(replaced.data["product_count"], 2)
        self.assertEqual(replaced.data["food_count"], 1)
        self.assertEqual(replaced.data["food_restaurant"]["id"], self.other_restaurant.id)

    def test_atomic_cod_checkout_promo_and_cancellation_restores_stock(self):
        headers, _ = self._auth_headers("maya@aurabuy.com", "Customer@1234")
        initial_stock = self.product.stock
        initial_sales = self.product.sales_count

        # Add both product and food
        self.client.post(
            "/api/cart/add/",
            {"item_type": "product", "product_id": self.product.id, "quantity": 2},
            format="json",
            **headers,
        )
        self.client.post(
            "/api/cart/add/",
            {"item_type": "menu_item", "menu_item_id": self.menu_item.id, "quantity": 2},
            format="json",
            **headers,
        )

        # Checkout ONLY the product bag with AURA15
        place = self.client.post(
            "/api/orders/place/",
            {
                "order_type": "product",
                "full_name": "Maya Patel",
                "phone": "+1 555 482 1930",
                "street_address": "418 Maple Terrace",
                "city": "Austin",
                "state": "TX",
                "postal_code": "78704",
                "promo_code": "AURA15",
            },
            format="json",
            **headers,
        )
        self.assertEqual(place.status_code, status.HTTP_201_CREATED, place.data)
        order_id = place.data["id"]
        self.assertEqual(place.data["payment_method"], "cod")
        self.assertTrue(place.data["order_number"].startswith("AB-"))

        # Verify stock decremented and sales incremented
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, initial_stock - 2)
        self.assertEqual(self.product.sales_count, initial_sales + 2)

        # Verify product bag cleared while food bag stays intact
        cart = self.client.get("/api/cart/", **headers)
        self.assertEqual(cart.data["product_count"], 0)
        self.assertEqual(cart.data["food_count"], 2)

        # Other customer cannot view Maya's order
        other_headers, _ = self._auth_headers("liam@aurabuy.com", "Customer@1234")
        forbidden = self.client.get(f"/api/orders/{order_id}/", **other_headers)
        self.assertEqual(forbidden.status_code, status.HTTP_403_FORBIDDEN)

        # Cancelling restores stock
        cancel = self.client.post(f"/api/orders/{order_id}/cancel/", {}, format="json", **headers)
        self.assertEqual(cancel.status_code, status.HTTP_200_OK)
        self.assertEqual(cancel.data["status"], "cancelled")
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, initial_stock)
        self.assertEqual(self.product.sales_count, initial_sales)

    def test_admin_rbac_stats_and_crud(self):
        # Customer forbidden from admin endpoints
        cust_headers, _ = self._auth_headers("maya@aurabuy.com", "Customer@1234")
        self.assertEqual(
            self.client.get("/api/admin-dashboard/stats/", **cust_headers).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.get("/api/orders/all/", **cust_headers).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.get("/api/auth/users/", **cust_headers).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Admin can read stats & manage resources
        admin_headers, _ = self._auth_headers("admin@aurabuy.com", "Admin@1234")
        stats = self.client.get("/api/admin-dashboard/stats/", **admin_headers)
        self.assertEqual(stats.status_code, status.HTTP_200_OK)
        self.assertEqual(stats.data["total_products"], 20)
        self.assertEqual(stats.data["total_restaurants"], 6)

        # Admin creates, updates, and deletes a product
        created = self.client.post(
            "/api/products/",
            {
                "category": self.category.id,
                "name": "Test Linen Napkin Set",
                "brand": "AuraBuy Test",
                "short_description": "Soft linen napkins.",
                "description": "Set of 4 woven linen napkins.",
                "price": "28.00",
                "stock": 15,
                "image_url": "https://images.unsplash.com/photo-1580301762395-21ce84d00bc6?auto=format&fit=crop&w=800&q=80",
                "is_active": True,
            },
            format="json",
            **admin_headers,
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED, created.data)
        pid = created.data["id"]

        patched = self.client.patch(
            f"/api/products/{pid}/",
            {"stock": 42},
            format="json",
            **admin_headers,
        )
        self.assertEqual(patched.status_code, status.HTTP_200_OK)
        self.assertEqual(patched.data["stock"], 42)

        deleted = self.client.delete(f"/api/products/{pid}/", **admin_headers)
        self.assertEqual(deleted.status_code, status.HTTP_204_NO_CONTENT)

        # Admin updates an order status
        order = Order.objects.first()
        st_res = self.client.patch(
            f"/api/orders/{order.id}/status/",
            {"status": "shipped"},
            format="json",
            **admin_headers,
        )
        self.assertEqual(st_res.status_code, status.HTTP_200_OK)
        self.assertEqual(st_res.data["status"], "shipped")
