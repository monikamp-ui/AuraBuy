import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../services/api";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

const EMPTY_CART = {
  product_items: [],
  food_items: [],
  product_count: 0,
  food_count: 0,
  total_count: 0,
  product_subtotal: "0.00",
  product_delivery_fee: "0.00",
  product_total: "0.00",
  free_shipping_threshold: "75.00",
  food_subtotal: "0.00",
  food_delivery_fee: "0.00",
  food_total: "0.00",
  food_restaurant: null,
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return;
    }
    setLoading(true);
    try {
      const data = await api.get("/cart/");
      setCart(data);
    } catch {
      // keep existing state on transient error
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addProduct = async (productId, quantity = 1) => {
    const data = await api.post("/cart/add/", {
      item_type: "product",
      product_id: productId,
      quantity,
    });
    setCart(data);
    return data;
  };

  const addMenuItem = async (menuItemId, quantity = 1, replaceRestaurant = false) => {
    const data = await api.post("/cart/add/", {
      item_type: "menu_item",
      menu_item_id: menuItemId,
      quantity,
      replace_restaurant: replaceRestaurant,
    });
    setCart(data);
    return data;
  };

  const updateItemQuantity = async (itemId, quantity) => {
    const data = await api.patch(`/cart/items/${itemId}/`, { quantity });
    setCart(data);
    return data;
  };

  const removeItem = async (itemId) => {
    const data = await api.delete(`/cart/items/${itemId}/`);
    setCart(data);
    return data;
  };

  const clearCart = async (itemType = "all") => {
    const data = await api.post("/cart/clear/", { item_type: itemType });
    setCart(data);
    return data;
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        fetchCart,
        addProduct,
        addMenuItem,
        updateItemQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
