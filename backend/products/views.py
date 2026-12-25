from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Category, Product, ProductReview, SpecialOffer
from .serializers import (
    CategorySerializer,
    ProductDetailSerializer,
    ProductListSerializer,
    ProductReviewSerializer,
    ProductWriteSerializer,
    SpecialOfferSerializer,
)


class IsAdminOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None

    def get_queryset(self):
        return Category.objects.annotate(
            product_count=Count("products", filter=Q(products__is_active=True))
        ).order_by("display_order", "name")


class ProductViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminOrReadOnly]
    lookup_field = "slug"

    def get_object(self):
        queryset = self.filter_queryset(self.get_queryset())
        lookup = self.kwargs.get(self.lookup_field)
        if str(lookup).isdigit():
            obj = get_object_or_404(queryset, pk=int(lookup))
        else:
            obj = get_object_or_404(queryset, slug=lookup)
        self.check_object_permissions(self.request, obj)
        return obj

    def get_queryset(self):
        qs = Product.objects.select_related("category")
        if self.action == "list" and self.request.query_params.get("include_inactive") != "true":
            qs = qs.filter(is_active=True)
        elif (
            self.action == "list"
            and self.request.query_params.get("include_inactive") == "true"
            and not (self.request.user.is_authenticated and self.request.user.is_staff)
        ):
            qs = qs.filter(is_active=True)

        params = self.request.query_params
        search = params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(description__icontains=search)
                | Q(short_description__icontains=search)
                | Q(brand__icontains=search)
                | Q(category__name__icontains=search)
            )

        category = params.get("category", "").strip()
        if category and category != "all":
            if category.isdigit():
                qs = qs.filter(category_id=int(category))
            else:
                qs = qs.filter(category__slug=category)

        min_price = params.get("min_price")
        if min_price:
            try:
                qs = qs.filter(price__gte=float(min_price))
            except ValueError:
                pass

        max_price = params.get("max_price")
        if max_price:
            try:
                qs = qs.filter(price__lte=float(max_price))
            except ValueError:
                pass

        if params.get("featured") == "true":
            qs = qs.filter(is_featured=True)
        if params.get("bestseller") == "true":
            qs = qs.filter(is_bestseller=True)
        if params.get("in_stock") == "true":
            qs = qs.filter(stock__gt=0)

        sort = params.get("sort", "popular")
        sort_map = {
            "popular": "-sales_count",
            "price_asc": "price",
            "price_desc": "-price",
            "rating": "-rating",
            "newest": "-created_at",
            "name": "name",
        }
        qs = qs.order_by(sort_map.get(sort, "-sales_count"), "-id")
        return qs

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return ProductWriteSerializer
        if self.action == "retrieve":
            return ProductDetailSerializer
        return ProductListSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = serializer.save()
        return Response(ProductDetailSerializer(product).data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        product = serializer.save()
        return Response(ProductDetailSerializer(product).data)

    @action(
        detail=True,
        methods=["post"],
        permission_classes=[permissions.IsAuthenticated],
    )
    def reviews(self, request, slug=None):
        product = self.get_object()
        existing = ProductReview.objects.filter(product=product, user=request.user).first()
        if existing:
            serializer = ProductReviewSerializer(existing, data=request.data, partial=True)
        else:
            serializer = ProductReviewSerializer(
                data={**request.data, "product": product.id}
            )
        serializer.is_valid(raise_exception=True)
        review = serializer.save(user=request.user, product=product)
        product.recalculate_rating()
        return Response(
            ProductReviewSerializer(review).data,
            status=status.HTTP_200_OK if existing else status.HTTP_201_CREATED,
        )


class SpecialOfferListView(generics.ListAPIView):
    serializer_class = SpecialOfferSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        return SpecialOffer.objects.filter(is_active=True)


class ValidatePromoCodeView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        code = request.data.get("code", "").strip().upper()
        order_type = request.data.get("order_type", "all")
        try:
            subtotal = float(request.data.get("subtotal", 0))
        except (TypeError, ValueError):
            subtotal = 0

        if not code:
            return Response({"detail": "Please enter a promo code."}, status=status.HTTP_400_BAD_REQUEST)

        offer = SpecialOffer.objects.filter(promo_code__iexact=code, is_active=True).first()
        if not offer:
            return Response({"detail": "Invalid or expired promo code."}, status=status.HTTP_404_NOT_FOUND)

        if offer.offer_type != "all" and order_type != "all" and offer.offer_type != order_type:
            return Response(
                {"detail": f"Code {offer.promo_code} is only valid for {offer.get_offer_type_display()} orders."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if subtotal < float(offer.min_order):
            return Response(
                {"detail": f"Minimum order of ${offer.min_order:.2f} required for {offer.promo_code}."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        discount = round(subtotal * (offer.discount_percent / 100.0), 2)
        if offer.max_discount is not None:
            discount = min(discount, float(offer.max_discount))

        return Response(
            {
                "promo_code": offer.promo_code,
                "discount_percent": offer.discount_percent,
                "discount_amount": discount,
                "title": offer.title,
            }
        )


class FeaturedReviewsView(generics.ListAPIView):
    serializer_class = ProductReviewSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        return (
            ProductReview.objects.select_related("user", "product")
            .filter(rating__gte=4)
            .order_by("-rating", "-created_at")[:6]
        )
