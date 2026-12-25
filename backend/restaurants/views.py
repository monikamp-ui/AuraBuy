from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import MenuItem, Restaurant
from .serializers import (
    MenuItemSerializer,
    RestaurantDetailSerializer,
    RestaurantListSerializer,
)


class IsAdminOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)


class RestaurantViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminOrReadOnly]
    lookup_field = "slug"
    pagination_class = None

    def get_object(self):
        queryset = self.get_queryset()
        lookup = self.kwargs.get(self.lookup_field)
        if str(lookup).isdigit():
            return get_object_or_404(queryset, pk=int(lookup))
        return get_object_or_404(queryset, slug=lookup)

    def get_queryset(self):
        qs = Restaurant.objects.annotate(
            menu_count=Count("menu_items", filter=Q(menu_items__is_available=True))
        )
        params = self.request.query_params
        search = params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(cuisine_type__icontains=search)
                | Q(description__icontains=search)
                | Q(menu_items__name__icontains=search)
            ).distinct()

        cuisine = params.get("cuisine", "").strip()
        if cuisine and cuisine.lower() != "all":
            qs = qs.filter(cuisine_type__iexact=cuisine)

        if params.get("featured") == "true":
            qs = qs.filter(is_featured=True)
        if params.get("open_only") == "true":
            qs = qs.filter(is_open=True)

        sort = params.get("sort", "rating")
        if sort == "delivery_time":
            qs = qs.order_by("delivery_time_min", "-rating")
        elif sort == "delivery_fee":
            qs = qs.order_by("delivery_fee", "-rating")
        else:
            qs = qs.order_by("-is_featured", "-rating", "name")
        return qs

    def get_serializer_class(self):
        if self.action == "retrieve":
            return RestaurantDetailSerializer
        return RestaurantListSerializer

    @action(detail=True, methods=["get"])
    def menu(self, request, slug=None):
        restaurant = self.get_object()
        items = restaurant.menu_items.all()
        if request.query_params.get("veg") == "true":
            items = items.filter(is_veg=True)
        search = request.query_params.get("search", "").strip()
        if search:
            items = items.filter(Q(name__icontains=search) | Q(description__icontains=search))
        return Response(MenuItemSerializer(items, many=True).data)


class CuisineListView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        cuisines = (
            Restaurant.objects.values_list("cuisine_type", flat=True)
            .distinct()
            .order_by("cuisine_type")
        )
        return Response(list(cuisines))


class MenuItemViewSet(viewsets.ModelViewSet):
    serializer_class = MenuItemSerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None

    def get_queryset(self):
        qs = MenuItem.objects.select_related("restaurant")
        restaurant_id = self.request.query_params.get("restaurant")
        if restaurant_id and restaurant_id.isdigit():
            qs = qs.filter(restaurant_id=int(restaurant_id))
        return qs
