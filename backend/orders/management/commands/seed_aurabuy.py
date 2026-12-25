from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils.text import slugify

from accounts.models import Address
from orders.models import Order, OrderItem
from products.models import Category, Product, ProductReview, SpecialOffer
from restaurants.models import MenuItem, Restaurant

User = get_user_model()


class Command(BaseCommand):
    help = "Seed AuraBuy database with curated products, restaurants, menus, offers, users, and sample orders."

    def handle(self, *args, **options):
        self.stdout.write("Seeding AuraBuy database...")

        # 1. Users (hashed securely via Django set_password)
        admin_user, created = User.objects.get_or_create(
            email="admin@aurabuy.com",
            defaults={
                "username": "aurabuy_admin",
                "full_name": "Claire Bennett",
                "phone": "+1 555 210 9900",
                "is_staff": True,
                "is_superuser": True,
            },
        )
        if created:
            admin_user.set_password("Admin@1234")
            admin_user.save()

        customer, created = User.objects.get_or_create(
            email="maya@aurabuy.com",
            defaults={
                "username": "maya_patel",
                "full_name": "Maya Patel",
                "phone": "+1 555 482 1930",
            },
        )
        if created:
            customer.set_password("Customer@1234")
            customer.save()

        reviewer2, created = User.objects.get_or_create(
            email="liam@aurabuy.com",
            defaults={
                "username": "liam_carter",
                "full_name": "Liam Carter",
                "phone": "+1 555 319 8842",
            },
        )
        if created:
            reviewer2.set_password("Customer@1234")
            reviewer2.save()

        reviewer3, created = User.objects.get_or_create(
            email="sophia@aurabuy.com",
            defaults={
                "username": "sophia_lin",
                "full_name": "Sophia Lin",
                "phone": "+1 555 774 2210",
            },
        )
        if created:
            reviewer3.set_password("Customer@1234")
            reviewer3.save()

        # Saved addresses
        Address.objects.get_or_create(
            user=customer,
            label="Home",
            defaults={
                "recipient_name": "Maya Patel",
                "phone": "+1 555 482 1930",
                "street_address": "418 Maple Terrace, Apt 4B",
                "city": "Austin",
                "state": "TX",
                "postal_code": "78704",
                "is_default": True,
            },
        )
        Address.objects.get_or_create(
            user=customer,
            label="Work",
            defaults={
                "recipient_name": "Maya Patel",
                "phone": "+1 555 482 1930",
                "street_address": "920 Congress Ave, Suite 310",
                "city": "Austin",
                "state": "TX",
                "postal_code": "78701",
                "is_default": False,
            },
        )

        # 2. Categories
        categories_data = [
            {
                "name": "Electronics",
                "description": "Thoughtfully designed audio, smart devices, and everyday tech essentials.",
                "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85",
                "display_order": 1,
            },
            {
                "name": "Fashion",
                "description": "Warm neutral staples, linen silhouettes, and timeless seasonal wardrobe pieces.",
                "image_url": "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=85",
                "display_order": 2,
            },
            {
                "name": "Home Essentials",
                "description": "Artisanal ceramics, soft textiles, and serene objects crafted for daily living.",
                "image_url": "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=85",
                "display_order": 3,
            },
            {
                "name": "Beauty",
                "description": "Clean botanical skincare, soothing serums, and warm signature fragrances.",
                "image_url": "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=85",
                "display_order": 4,
            },
            {
                "name": "Accessories",
                "description": "Leather goods, sculptural sunglasses, and refined everyday accents.",
                "image_url": "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=85",
                "display_order": 5,
            },
        ]

        cat_map = {}
        for cd in categories_data:
            cat, _ = Category.objects.update_or_create(
                slug=slugify(cd["name"]),
                defaults=cd,
            )
            cat_map[cd["name"]] = cat

        # 3. Products (20 rich items across 5 categories)
        products_data = [
            # Electronics
            {
                "category": "Electronics",
                "name": "AuraSound Studio Wireless Headphones",
                "brand": "AuraSound",
                "sku": "EL-1001",
                "short_description": "Active noise-cancelling over-ear headphones in warm espresso finish.",
                "description": "Engineered for rich studio acoustics and all-day comfort, AuraSound Studio delivers 40 hours of battery life, plush memory-foam earcups, adaptive noise cancellation, and multipoint Bluetooth 5.3 pairing.",
                "price": Decimal("189.00"),
                "compare_at_price": Decimal("239.00"),
                "stock": 28,
                "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.90"),
                "sales_count": 342,
                "is_featured": True,
                "is_bestseller": True,
            },
            {
                "category": "Electronics",
                "name": "Solstice Minimalist Smart Watch",
                "brand": "Solstice Tech",
                "sku": "EL-1002",
                "short_description": "AMOLED fitness & wellness watch with hand-stitched tan leather strap.",
                "description": "Track sleep, heart rate, steps, and mindfulness sessions on a crisp sapphire-glass display. Built with a brushed aluminum case, 7-day battery endurance, and water resistance up to 50m.",
                "price": Decimal("149.00"),
                "compare_at_price": Decimal("179.00"),
                "stock": 19,
                "image_url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.75"),
                "sales_count": 218,
                "is_featured": True,
                "is_bestseller": True,
            },
            {
                "category": "Electronics",
                "name": "EchoLoom Woven Bluetooth Speaker",
                "brand": "AuraSound",
                "sku": "EL-1003",
                "short_description": "Warm 360-degree portable speaker wrapped in acoustic linen fabric.",
                "description": "Designed to blend seamlessly onto wooden shelves and coffee tables, EchoLoom pairs timeless acoustic fabric with room-filling sound, stereo pairing, and 18 hours of USB-C rechargeable playback.",
                "price": Decimal("119.00"),
                "compare_at_price": None,
                "stock": 9,
                "image_url": "https://images.unsplash.com/photo-1589003077984-894e133dabab?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.68"),
                "sales_count": 154,
                "is_featured": False,
                "is_bestseller": False,
            },
            {
                "category": "Electronics",
                "name": "KinoPocket Instant Film Camera",
                "brand": "KinoOptics",
                "sku": "EL-1004",
                "short_description": "Retro-inspired analog instant camera with soft built-in flash.",
                "description": "Capture tactile memories in seconds. Features automatic exposure control, a precision glass lens, selfie mirror, and a warm matte body that fits comfortably in your tote or jacket pocket.",
                "price": Decimal("94.00"),
                "compare_at_price": Decimal("115.00"),
                "stock": 14,
                "image_url": "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.80"),
                "sales_count": 189,
                "is_featured": False,
                "is_bestseller": True,
            },
            # Fashion
            {
                "category": "Fashion",
                "name": "Sienna Relaxed Trench Coat",
                "brand": "Maison Vale",
                "sku": "FA-2001",
                "short_description": "Water-resistant cotton gabardine coat with belted waist.",
                "description": "An effortlessly tailored transitional layer spun from breathable organic cotton twill. Detailed with horn buttons, storm flaps, deep welt pockets, and a fluid relaxed drape.",
                "price": Decimal("168.00"),
                "compare_at_price": Decimal("210.00"),
                "stock": 16,
                "image_url": "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.88"),
                "sales_count": 205,
                "is_featured": True,
                "is_bestseller": True,
            },
            {
                "category": "Fashion",
                "name": "Oatmeal Cashmere Blend Knit",
                "brand": "Maison Vale",
                "sku": "FA-2002",
                "short_description": "Ultra-soft crewneck sweater in warm toasted almond.",
                "description": "Knitted from responsibly sourced merino wool and cashmere for featherlight warmth without bulk. Ribbed cuffs and a relaxed shoulder silhouette make it a perennial layering piece.",
                "price": Decimal("88.00"),
                "compare_at_price": None,
                "stock": 24,
                "image_url": "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.82"),
                "sales_count": 276,
                "is_featured": False,
                "is_bestseller": True,
            },
            {
                "category": "Fashion",
                "name": "Terracotta Suede Court Sneakers",
                "brand": "Stride Studio",
                "sku": "FA-2003",
                "short_description": "Low-profile everyday sneakers with cushioned cork insoles.",
                "description": "Hand-finished Italian suede uppers paired with flexible natural rubber soles. Lightweight arch support keeps you comfortable from morning coffee runs to evening strolls.",
                "price": Decimal("112.00"),
                "compare_at_price": Decimal("138.00"),
                "stock": 8,
                "image_url": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.72"),
                "sales_count": 168,
                "is_featured": False,
                "is_bestseller": False,
            },
            {
                "category": "Fashion",
                "name": "Sandstone Linen Button-Down Shirt",
                "brand": "Coastal Loom",
                "sku": "FA-2004",
                "short_description": "Pre-washed European flax linen shirt for effortless comfort.",
                "description": "Garment-washed for lived-in softness from day one, this airy linen shirt features mother-of-pearl buttons, a curved hem, and a subtle warm tint that pairs beautifully with denim or trousers.",
                "price": Decimal("64.00"),
                "compare_at_price": None,
                "stock": 35,
                "image_url": "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.65"),
                "sales_count": 141,
                "is_featured": False,
                "is_bestseller": False,
            },
            # Home Essentials
            {
                "category": "Home Essentials",
                "name": "Clay Artisan Ceramic Vase Set",
                "brand": "Hearth & Kiln",
                "sku": "HM-3001",
                "short_description": "Set of three matte stoneware vases in warm cream and terracotta.",
                "description": "Wheel-thrown in small batches and finished with a velvety tactile glaze. Ideal for dried pampas stems, fresh eucalyptus branches, or styling solo on dining tables and mantels.",
                "price": Decimal("58.00"),
                "compare_at_price": Decimal("74.00"),
                "stock": 32,
                "image_url": "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.92"),
                "sales_count": 310,
                "is_featured": True,
                "is_bestseller": True,
            },
            {
                "category": "Home Essentials",
                "name": "Amber Fig Soy Wax Candle",
                "brand": "Luma Atelier",
                "sku": "HM-3002",
                "short_description": "Hand-poured 55-hour candle with notes of roasted fig, cedar & vanilla.",
                "description": "Crafted from 100% organic soy wax and pure botanical essential oils inside a reusable smoked-glass vessel. Cotton wick ensures a clean, even burn that gently scents living spaces.",
                "price": Decimal("34.00"),
                "compare_at_price": None,
                "stock": 48,
                "image_url": "https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.85"),
                "sales_count": 420,
                "is_featured": True,
                "is_bestseller": True,
            },
            {
                "category": "Home Essentials",
                "name": "Brass Glow Modern Table Lamp",
                "brand": "Hearth & Kiln",
                "sku": "HM-3003",
                "short_description": "Minimalist brushed brass bedside lamp with warm dimmer bulb.",
                "description": "Bring calm ambient lighting to reading nooks and nightstands. Includes an inline rotary dimmer switch, weighted marble base, and a warm-white 2700K LED filament globe.",
                "price": Decimal("92.00"),
                "compare_at_price": Decimal("118.00"),
                "stock": 12,
                "image_url": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.78"),
                "sales_count": 134,
                "is_featured": False,
                "is_bestseller": False,
            },
            {
                "category": "Home Essentials",
                "name": "Belgian Waffle Throw Blanket",
                "brand": "SoftWeave",
                "sku": "HM-3004",
                "short_description": "Chunky waffle-knit organic cotton throw in warm blush beige.",
                "description": "Drape over sofas or beds for effortless warmth and texture. Loomed from OEKO-TEX certified long-staple cotton with hand-knotted fringe along both ends.",
                "price": Decimal("68.00"),
                "compare_at_price": None,
                "stock": 22,
                "image_url": "https://images.unsplash.com/photo-1580301762395-21ce84d00bc6?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.83"),
                "sales_count": 192,
                "is_featured": False,
                "is_bestseller": False,
            },
            # Beauty
            {
                "category": "Beauty",
                "name": "Botanical Radiance Facial Serum",
                "brand": "Veda Botanics",
                "sku": "BT-4001",
                "short_description": "Vitamin C, rosehip & squalane brightening elixir (30ml).",
                "description": "A silky fast-absorbing daily serum formulated with cold-pressed rosehip oil, gentle stabilized Vitamin C, and plant squalane to visibly illuminate dull skin and restore lasting hydration.",
                "price": Decimal("46.00"),
                "compare_at_price": Decimal("58.00"),
                "stock": 40,
                "image_url": "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.91"),
                "sales_count": 388,
                "is_featured": True,
                "is_bestseller": True,
            },
            {
                "category": "Beauty",
                "name": "Santal & Warm Peach Eau de Parfum",
                "brand": "Atelier Aura",
                "sku": "BT-4002",
                "short_description": "Small-batch gender-neutral perfume with sandalwood & nectar.",
                "description": "Top notes of sunlit white peach and cardamom unfold into creamy sandalwood, iris root, and soft musk. Housed in a weighted recyclable glass flacon crafted for your vanity.",
                "price": Decimal("78.00"),
                "compare_at_price": None,
                "stock": 18,
                "image_url": "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.87"),
                "sales_count": 264,
                "is_featured": False,
                "is_bestseller": True,
            },
            {
                "category": "Beauty",
                "name": "Velvet Rose Whipped Body Cream",
                "brand": "Veda Botanics",
                "sku": "BT-4003",
                "short_description": "Shea butter & damask rose deep hydration body balm.",
                "description": "Richly whipped botanical cream that melts instantly into skin without greasy residue. Infused with raw shea butter, sweet almond oil, and calming rose hydrosol.",
                "price": Decimal("29.00"),
                "compare_at_price": None,
                "stock": 30,
                "image_url": "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.74"),
                "sales_count": 176,
                "is_featured": False,
                "is_bestseller": False,
            },
            {
                "category": "Beauty",
                "name": "Mineral Dew Tinted Lip & Cheek Oil",
                "brand": "Atelier Aura",
                "sku": "BT-4004",
                "short_description": "Hydrating terracotta rose tint with jojoba & vitamin E.",
                "description": "Effortless monochromatic glow in a single swipe. Gives lips and cheeks a sheer, buildable flush of warm terracotta while locking in moisture for hours.",
                "price": Decimal("24.00"),
                "compare_at_price": Decimal("30.00"),
                "stock": 5,
                "image_url": "https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.79"),
                "sales_count": 229,
                "is_featured": False,
                "is_bestseller": False,
            },
            # Accessories
            {
                "category": "Accessories",
                "name": "Espresso Full-Grain Leather Tote",
                "brand": "Tanner & Co",
                "sku": "AC-5001",
                "short_description": "Structured everyday tote fitting up to a 15-inch laptop.",
                "description": "Handcrafted from vegetable-tanned leather that develops a rich patina over time. Features solid brass hardware, a padded laptop sleeve, and zippered inner pocket.",
                "price": Decimal("154.00"),
                "compare_at_price": Decimal("195.00"),
                "stock": 14,
                "image_url": "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.94"),
                "sales_count": 295,
                "is_featured": True,
                "is_bestseller": True,
            },
            {
                "category": "Accessories",
                "name": "Tortoise Acetate Sun Frames",
                "brand": "Solis Eyewear",
                "sku": "AC-5002",
                "short_description": "UV400 polarized sunglasses with warm amber lenses.",
                "description": "Carved from Italian Mazzucchelli cellulose acetate with five-barrel stainless steel hinges. Warm amber polarized lenses cut glare while softening bright daylight.",
                "price": Decimal("72.00"),
                "compare_at_price": None,
                "stock": 27,
                "image_url": "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.71"),
                "sales_count": 162,
                "is_featured": False,
                "is_bestseller": False,
            },
            {
                "category": "Accessories",
                "name": "Nomad Slim Cardholder Wallet",
                "brand": "Tanner & Co",
                "sku": "AC-5003",
                "short_description": "RFID-protected pocket wallet crafted from cognac leather.",
                "description": "Minimalist silhouette holding up to 8 cards and folded bills effortlessly. Burnished edges and saddle stitching deliver lifetime durability.",
                "price": Decimal("42.00"),
                "compare_at_price": None,
                "stock": 42,
                "image_url": "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.80"),
                "sales_count": 248,
                "is_featured": False,
                "is_bestseller": False,
            },
            {
                "category": "Accessories",
                "name": "Sculpted Gold Vermeil Hoop Duo",
                "brand": "Lumen Jewelry",
                "sku": "AC-5004",
                "short_description": "Hypoallergenic 18k gold vermeil huggie & medium hoops.",
                "description": "Featherlight hollow-core hoops plated in thick 18k gold over recycled sterling silver. Tarnish-resistant, nickel-free, and finished with a click-top clasp.",
                "price": Decimal("52.00"),
                "compare_at_price": Decimal("66.00"),
                "stock": 21,
                "image_url": "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=85",
                "rating": Decimal("4.86"),
                "sales_count": 198,
                "is_featured": False,
                "is_bestseller": False,
            },
        ]

        product_map = {}
        for pd in products_data:
            cat_name = pd.pop("category")
            slug = slugify(pd["name"])
            prod, _ = Product.objects.update_or_create(
                slug=slug,
                defaults={**pd, "category": cat_map[cat_name]},
            )
            product_map[pd["name"]] = prod

        # 4. Product Reviews (so homepage & detail pages have authentic DB-backed reviews)
        reviews_seed = [
            (
                "AuraSound Studio Wireless Headphones",
                customer,
                5,
                "Effortlessly warm sound & comfort",
                "I wear these for six-hour design sessions without a hint of ear fatigue. The espresso colorway matches everything on my desk and shipping arrived right on schedule.",
            ),
            (
                "Clay Artisan Ceramic Vase Set",
                reviewer2,
                5,
                "Elevated our entire dining room",
                "The matte stoneware finish feels genuinely handcrafted. Packed thoughtfully and looks far more expensive than the price tag.",
            ),
            (
                "Espresso Full-Grain Leather Tote",
                reviewer3,
                5,
                "My daily carry everywhere",
                "Fits my laptop, notebook, water bottle, and pouch with structure to spare. Plus I love ordering dinner from the same AuraBuy account.",
            ),
            (
                "Botanical Radiance Facial Serum",
                customer,
                5,
                "Subtle glow after just one week",
                "Zero irritation, sinks in within seconds, and smells faintly of sweet citrus and rosehip. Definitely reordering.",
            ),
            (
                "Amber Fig Soy Wax Candle",
                reviewer2,
                4,
                "Cozy evening scent",
                "Fills our apartment softly without being overpowering. Burns super evenly and the glass jar looks lovely once lit.",
            ),
            (
                "Sienna Relaxed Trench Coat",
                reviewer3,
                5,
                "Tailored yet relaxed",
                "The drape on this coat is incredible. Warm neutral tone goes over knits and dresses alike — easily my favorite piece this season.",
            ),
        ]
        for prod_name, user, rating, title, comment in reviews_seed:
            prod = product_map.get(prod_name)
            if prod:
                ProductReview.objects.update_or_create(
                    product=prod,
                    user=user,
                    defaults={"rating": rating, "title": title, "comment": comment},
                )
                prod.recalculate_rating()

        # 5. Special Offers / Promo Codes
        offers_data = [
            {
                "title": "Welcome to AuraBuy",
                "subtitle": "Take 15% off your first shopping bag over $50 with Cash on Delivery.",
                "badge": "First Order",
                "promo_code": "AURA15",
                "discount_percent": 15,
                "min_order": Decimal("50.00"),
                "max_discount": Decimal("40.00"),
                "image_url": "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=85",
                "offer_type": "product",
                "cta_label": "Shop Collection",
                "cta_link": "/shop",
                "display_order": 1,
            },
            {
                "title": "Cozy Night In Feast",
                "subtitle": "Save 20% on restaurant food orders above $25 — hot to your doorstep.",
                "badge": "Food Deal",
                "promo_code": "FEAST20",
                "discount_percent": 20,
                "min_order": Decimal("25.00"),
                "max_discount": Decimal("18.00"),
                "image_url": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1000&q=85",
                "offer_type": "food",
                "cta_label": "Order Food",
                "cta_link": "/restaurants",
                "display_order": 2,
            },
            {
                "title": "Weekend Essentials Edit",
                "subtitle": "Enjoy 10% off anything across Shop or Dining on orders over $30.",
                "badge": "Sitewide",
                "promo_code": "WARM10",
                "discount_percent": 10,
                "min_order": Decimal("30.00"),
                "max_discount": Decimal("25.00"),
                "image_url": "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1000&q=85",
                "offer_type": "all",
                "cta_label": "Explore Now",
                "cta_link": "/shop",
                "display_order": 3,
            },
        ]
        for od in offers_data:
            SpecialOffer.objects.update_or_create(
                promo_code=od["promo_code"],
                defaults=od,
            )

        # 6. Restaurants & Menu Items (6 distinct restaurants, 5–6 dishes each)
        restaurants_data = [
            {
                "name": "Trattoria Terracotta",
                "cuisine_type": "Italian",
                "description": "Wood-fired sourdough pizzas, hand-rolled pasta, and Tuscan comfort classics crafted with imported olive oil and San Marzano tomatoes.",
                "image_url": "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=85",
                "banner_url": "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1400&q=85",
                "rating": Decimal("4.85"),
                "review_count": 412,
                "delivery_time_min": 25,
                "delivery_time_max": 35,
                "delivery_fee": Decimal("2.99"),
                "min_order": Decimal("15.00"),
                "address": "214 S Lamar Blvd",
                "city": "Austin",
                "opening_hours": "11:00 AM - 10:30 PM",
                "is_featured": True,
                "is_open": True,
                "menu": [
                    ("Truffle Burrata Margherita", "Wood-fired crust, San Marzano tomato sauce, creamy burrata, basil & truffle oil.", "Wood-Fired Pizza", Decimal("18.50"), "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=700&q=80", True, True, 18),
                    ("Spicy Diavola Sourdough Pizza", "Crisp pepperoni, Calabrian chili honey, fior di latte & oregano.", "Wood-Fired Pizza", Decimal("20.00"), "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=700&q=80", False, True, 18),
                    ("Cacio e Pepe Tagliolini", "Fresh egg pasta tossed with aged Pecorino Romano and toasted black pepper.", "Handmade Pasta", Decimal("17.00"), "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=700&q=80", True, False, 15),
                    ("Slow-Braised Beef Ragu", "Pappardelle ribbons coated in rich 6-hour Chianti beef ragu & parmesan.", "Handmade Pasta", Decimal("21.50"), "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=700&q=80", False, True, 20),
                    ("Classic Espresso Tiramisu", "Mascarpone mousse layered with espresso-soaked savoiardi & dark cocoa.", "Desserts", Decimal("9.50"), "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=700&q=80", True, True, 5),
                ],
            },
            {
                "name": "Saffron & Ember Kitchen",
                "cuisine_type": "Indian",
                "description": "Aromatic slow-simmered curries, smoky tandoori plates, and freshly baked garlic naan prepared with whole roasted spices.",
                "image_url": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=85",
                "banner_url": "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=85",
                "rating": Decimal("4.92"),
                "review_count": 538,
                "delivery_time_min": 30,
                "delivery_time_max": 45,
                "delivery_fee": Decimal("2.49"),
                "min_order": Decimal("18.00"),
                "address": "608 E 6th Street",
                "city": "Austin",
                "opening_hours": "11:30 AM - 11:00 PM",
                "is_featured": True,
                "is_open": True,
                "menu": [
                    ("Charcoal Butter Chicken", "Tender tandoori chicken simmered in velvety tomato, butter & fenugreek gravy.", "Signature Curries", Decimal("18.00"), "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=700&q=80", False, True, 20),
                    ("Paneer Tikka Masala", "Grilled cottage cheese cubes folded into spiced onion-tomato cream sauce.", "Signature Curries", Decimal("16.50"), "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=700&q=80", True, True, 18),
                    ("Royal Hyderabadi Biryani", "Fragrant basmati rice slow-cooked with saffron, caramelized onions & herbs.", "Rice & Breads", Decimal("19.50"), "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=700&q=80", False, True, 22),
                    ("Garlic Butter Naan Basket", "Two pillowy clay-oven flatbreads brushed with roasted garlic ghee.", "Rice & Breads", Decimal("6.50"), "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=700&q=80", True, False, 10),
                    ("Alphonso Mango Lassi", "Chilled yogurt smoothie blended with ripe Alphonso mango and cardamom.", "Drinks", Decimal("5.50"), "https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=700&q=80", True, False, 5),
                ],
            },
            {
                "name": "Kuro Nori Ramen & Sushi",
                "cuisine_type": "Japanese",
                "description": "Silky 18-hour tonkotsu broths, hand-torched sushi rolls, and crispy small plates crafted daily with sushi-grade fish.",
                "image_url": "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=900&q=85",
                "banner_url": "https://images.unsplash.com/photo-1553621042-f6e147245754?auto=format&fit=crop&w=1400&q=85",
                "rating": Decimal("4.80"),
                "review_count": 294,
                "delivery_time_min": 25,
                "delivery_time_max": 40,
                "delivery_fee": Decimal("3.49"),
                "min_order": Decimal("16.00"),
                "address": "1102 W 5th Street",
                "city": "Austin",
                "opening_hours": "12:00 PM - 10:00 PM",
                "is_featured": True,
                "is_open": True,
                "menu": [
                    ("Rich Tonkotsu Ramen", "Slow-simmered pork broth, chashu belly, ajitama egg, bamboo & black garlic oil.", "Ramen Bowls", Decimal("17.50"), "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=700&q=80", False, True, 18),
                    ("Spicy Miso Tofu Ramen", "Umami sesame-miso broth, crispy seared tofu, sweet corn, scallions & chili crisp.", "Ramen Bowls", Decimal("16.00"), "https://images.unsplash.com/photo-1591814468924-caf88d1232e1?auto=format&fit=crop&w=700&q=80", True, False, 15),
                    ("Dragon Salmon Crunch Roll", "8 pcs fresh Atlantic salmon, avocado, cucumber, spicy mayo & crispy tempura.", "Sushi Rolls", Decimal("15.50"), "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?auto=format&fit=crop&w=700&q=80", False, True, 14),
                    ("Crispy Vegetable Gyoza", "Six pan-seared dumplings filled with shiitake, cabbage & ginger soy dip.", "Starters", Decimal("8.50"), "https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?auto=format&fit=crop&w=700&q=80", True, False, 10),
                    ("Matcha Yuzu Cheesecake", "Light Japanese-style cheesecake infused with ceremonial Uji matcha.", "Desserts", Decimal("8.00"), "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=700&q=80", True, False, 5),
                ],
            },
            {
                "name": "Hearthstone Craft Burgers",
                "cuisine_type": "American",
                "description": "Grass-fed smashed patties seared on cast iron, toasted brioche buns, hand-cut truffle fries, and thick custard shakes.",
                "image_url": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=85",
                "banner_url": "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1400&q=85",
                "rating": Decimal("4.72"),
                "review_count": 376,
                "delivery_time_min": 20,
                "delivery_time_max": 30,
                "delivery_fee": Decimal("1.99"),
                "min_order": Decimal("12.00"),
                "address": "842 Congress Ave",
                "city": "Austin",
                "opening_hours": "11:00 AM - 11:30 PM",
                "is_featured": True,
                "is_open": True,
                "menu": [
                    ("Caramelized Smash Double", "Two grass-fed beef patties, aged cheddar, balsamic onions & house aioli.", "Craft Burgers", Decimal("14.50"), "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=80", False, True, 12),
                    ("Crispy Hot Honey Chicken", "Buttermilk fried chicken thigh, slaw, dill pickles & smoky hot honey.", "Craft Burgers", Decimal("13.90"), "https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=700&q=80", False, True, 14),
                    ("Roasted Portobello Stack", "Herb-grilled mushroom cap, melted provolone, arugula & sun-dried pesto.", "Craft Burgers", Decimal("13.00"), "https://images.unsplash.com/photo-1520072959219-c595dc870360?auto=format&fit=crop&w=700&q=80", True, False, 12),
                    ("Truffle Parmesan Fries", "Golden shoestring fries dusted with parmesan, parsley & white truffle oil.", "Sides", Decimal("7.50"), "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=700&q=80", True, True, 8),
                    ("Salted Caramel Espresso Shake", "Hand-spun vanilla custard blended with cold brew & sea-salt caramel.", "Drinks", Decimal("7.00"), "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=700&q=80", True, False, 5),
                ],
            },
            {
                "name": "Olive & Fig Mezze Bar",
                "cuisine_type": "Mediterranean",
                "description": "Sun-drenched grain bowls, whipped tahini hummus, charcoal-grilled skewers, and warm pita baked throughout the day.",
                "image_url": "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=900&q=85",
                "banner_url": "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1400&q=85",
                "rating": Decimal("4.88"),
                "review_count": 219,
                "delivery_time_min": 20,
                "delivery_time_max": 35,
                "delivery_fee": Decimal("2.49"),
                "min_order": Decimal("14.00"),
                "address": "305 W 2nd Street",
                "city": "Austin",
                "opening_hours": "10:30 AM - 9:30 PM",
                "is_featured": False,
                "is_open": True,
                "menu": [
                    ("Harissa Chicken Mezze Bowl", "Charred chicken, saffron quinoa, cucumber salad, feta & lemon tahini.", "Grain Bowls", Decimal("16.50"), "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=700&q=80", False, True, 14),
                    ("Crispy Falafel & Whipped Hummus", "Six herb falafel fritters, silky chickpea hummus, pickled turnips & warm pita.", "Plates", Decimal("14.00"), "https://images.unsplash.com/photo-1593001874117-c99c800e3eb8?auto=format&fit=crop&w=700&q=80", True, True, 12),
                    ("Roasted Halloumi Warm Salad", "Golden halloumi, baby spinach, heirloom tomatoes, pomegranate & walnuts.", "Salads", Decimal("15.00"), "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=700&q=80", True, False, 10),
                    ("Pistachio Rose Baklava", "Flaky phyllo layers drenched in orange blossom honey & crushed pistachios.", "Desserts", Decimal("7.50"), "https://images.unsplash.com/photo-1519676867240-f03562e64548?auto=format&fit=crop&w=700&q=80", True, False, 5),
                ],
            },
            {
                "name": "Sol & Masa Taqueria",
                "cuisine_type": "Mexican",
                "description": "Heirloom corn tortillas pressed fresh daily, slow-roasted carnitas, bright citrus salsas, and handcrafted street tacos.",
                "image_url": "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=900&q=85",
                "banner_url": "https://images.unsplash.com/photo-1504544750208-dc0358e63f7f?auto=format&fit=crop&w=1400&q=85",
                "rating": Decimal("4.78"),
                "review_count": 308,
                "delivery_time_min": 20,
                "delivery_time_max": 30,
                "delivery_fee": Decimal("1.99"),
                "min_order": Decimal("12.00"),
                "address": "1520 E Cesar Chavez St",
                "city": "Austin",
                "opening_hours": "11:00 AM - 10:30 PM",
                "is_featured": False,
                "is_open": True,
                "menu": [
                    ("Smoky Chipotle Chicken Tacos", "Three heirloom corn tacos, charred corn slaw, avocado crema & pickled onion.", "Tacos", Decimal("14.00"), "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=700&q=80", False, True, 12),
                    ("Crispy Avocado Verde Tacos", "Beer-battered avocado, crunchy cabbage, salsa verde & cotija cheese.", "Tacos", Decimal("13.50"), "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=700&q=80", True, True, 12),
                    ("Loaded Fiesta Burrito Bowl", "Cilantro lime rice, black beans, grilled peppers, guacamole & pico de gallo.", "Bowls", Decimal("14.90"), "https://images.unsplash.com/photo-1543339308-43e59d6b73a6?auto=format&fit=crop&w=700&q=80", True, False, 14),
                    ("Cinnamon Churros & Dark Chocolate", "Warm crisp churros dusted in cinnamon sugar with warm chocolate dip.", "Desserts", Decimal("7.90"), "https://images.unsplash.com/photo-1624371414361-e670edf4898d?auto=format&fit=crop&w=700&q=80", True, True, 8),
                ],
            },
        ]

        rest_map = {}
        menu_map = {}
        for rd in restaurants_data:
            menu_list = rd.pop("menu")
            slug = slugify(rd["name"])
            rest, _ = Restaurant.objects.update_or_create(slug=slug, defaults=rd)
            rest_map[rd["name"]] = rest
            for name, desc, cat, price, img, is_veg, is_popular, prep in menu_list:
                mi, _ = MenuItem.objects.update_or_create(
                    restaurant=rest,
                    name=name,
                    defaults={
                        "description": desc,
                        "category": cat,
                        "price": price,
                        "image_url": img,
                        "is_available": True,
                        "is_veg": is_veg,
                        "is_popular": is_popular,
                        "prep_time": prep,
                    },
                )
                menu_map[name] = mi

        # 7. Sample orders so My Orders & Admin Dashboard show rich realistic data immediately
        if not Order.objects.exists():
            p1 = product_map["Clay Artisan Ceramic Vase Set"]
            p2 = product_map["Amber Fig Soy Wax Candle"]
            o1 = Order.objects.create(
                order_number="AB-2026-10421",
                user=customer,
                order_type="product",
                status="delivered",
                payment_method="cod",
                subtotal=Decimal("92.00"),
                delivery_fee=Decimal("0.00"),
                discount_amount=Decimal("0.00"),
                total_amount=Decimal("92.00"),
                full_name="Maya Patel",
                phone="+1 555 482 1930",
                street_address="418 Maple Terrace, Apt 4B",
                city="Austin",
                state="TX",
                postal_code="78704",
            )
            OrderItem.objects.create(
                order=o1,
                item_type="product",
                product=p1,
                item_name=p1.name,
                item_image=p1.image_url,
                unit_price=p1.price,
                quantity=1,
                line_total=p1.price,
            )
            OrderItem.objects.create(
                order=o1,
                item_type="product",
                product=p2,
                item_name=p2.name,
                item_image=p2.image_url,
                unit_price=p2.price,
                quantity=1,
                line_total=p2.price,
            )

            r1 = rest_map["Trattoria Terracotta"]
            m1 = menu_map["Truffle Burrata Margherita"]
            m2 = menu_map["Classic Espresso Tiramisu"]
            o2 = Order.objects.create(
                order_number="AB-2026-10488",
                user=customer,
                order_type="food",
                restaurant=r1,
                status="preparing",
                payment_method="cod",
                subtotal=Decimal("28.00"),
                delivery_fee=r1.delivery_fee,
                discount_amount=Decimal("0.00"),
                total_amount=Decimal("28.00") + r1.delivery_fee,
                full_name="Maya Patel",
                phone="+1 555 482 1930",
                street_address="418 Maple Terrace, Apt 4B",
                city="Austin",
                state="TX",
                postal_code="78704",
                notes="Extra chili flakes on the side please!",
            )
            OrderItem.objects.create(
                order=o2,
                item_type="menu_item",
                menu_item=m1,
                item_name=m1.name,
                item_image=m1.image_url,
                unit_price=m1.price,
                quantity=1,
                line_total=m1.price,
            )
            OrderItem.objects.create(
                order=o2,
                item_type="menu_item",
                menu_item=m2,
                item_name=m2.name,
                item_image=m2.image_url,
                unit_price=m2.price,
                quantity=1,
                line_total=m2.price,
            )

            p3 = product_map["AuraSound Studio Wireless Headphones"]
            o3 = Order.objects.create(
                order_number="AB-2026-10512",
                user=reviewer2,
                order_type="product",
                status="shipped",
                payment_method="cod",
                subtotal=p3.price,
                delivery_fee=Decimal("0.00"),
                discount_amount=Decimal("0.00"),
                total_amount=p3.price,
                full_name="Liam Carter",
                phone="+1 555 319 8842",
                street_address="77 Oakwood Ave",
                city="Austin",
                state="TX",
                postal_code="78702",
            )
            OrderItem.objects.create(
                order=o3,
                item_type="product",
                product=p3,
                item_name=p3.name,
                item_image=p3.image_url,
                unit_price=p3.price,
                quantity=1,
                line_total=p3.price,
            )

            r2 = rest_map["Saffron & Ember Kitchen"]
            m3 = menu_map["Charcoal Butter Chicken"]
            m4 = menu_map["Garlic Butter Naan Basket"]
            o4 = Order.objects.create(
                order_number="AB-2026-10539",
                user=reviewer3,
                order_type="food",
                restaurant=r2,
                status="confirmed",
                payment_method="cod",
                subtotal=Decimal("24.50"),
                delivery_fee=r2.delivery_fee,
                discount_amount=Decimal("0.00"),
                total_amount=Decimal("24.50") + r2.delivery_fee,
                full_name="Sophia Lin",
                phone="+1 555 774 2210",
                street_address="1905 Barton Springs Rd",
                city="Austin",
                state="TX",
                postal_code="78704",
            )
            OrderItem.objects.create(
                order=o4,
                item_type="menu_item",
                menu_item=m3,
                item_name=m3.name,
                item_image=m3.image_url,
                unit_price=m3.price,
                quantity=1,
                line_total=m3.price,
            )
            OrderItem.objects.create(
                order=o4,
                item_type="menu_item",
                menu_item=m4,
                item_name=m4.name,
                item_image=m4.image_url,
                unit_price=m4.price,
                quantity=1,
                line_total=m4.price,
            )

        self.stdout.write(self.style.SUCCESS("AuraBuy database seeded successfully!"))
        self.stdout.write("  Admin login:    admin@aurabuy.com / Admin@1234")
        self.stdout.write("  Customer login: maya@aurabuy.com  / Customer@1234")
