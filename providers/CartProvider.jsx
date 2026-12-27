"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

/**
 * Basket state — pure client state, no backend. Items snapshot the dish
 * (name/price/image) at add-time; the server re-prices everything from
 * the database at checkout, so these values are display-only.
 * The basket lives at /cart — there is no drawer.
 */
const CartContext = createContext(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState([]); // [{ id, name, price, image, qty, restaurantId, restaurantName }]
  const [lastAddedId, setLastAddedId] = useState(null);

  const addDish = useCallback((dish) => {
    setItems((prev) => {
      const found = prev.find((i) => i.id === dish.id);
      if (found) {
        return prev.map((i) => (i.id === dish.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          id: dish.id,
          name: dish.name,
          price: dish.price,
          image: dish.image,
          qty: 1,
          restaurantId: dish.restaurantId || null,
          restaurantName: dish.restaurantName || "",
        },
      ];
    });
    setLastAddedId(dish.id);
    window.setTimeout(() => setLastAddedId(null), 1400);
  }, []);

  const setQty = useCallback((id, qty) => {
    setItems((prev) =>
      qty <= 0
        ? prev.filter((i) => i.id !== id)
        : prev.map((i) => (i.id === id ? { ...i, qty } : i)),
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(() => {
    const count = items.reduce((s, i) => s + i.qty, 0);
    const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
    return { items, count, subtotal, addDish, setQty, clear, lastAddedId };
  }, [items, addDish, setQty, clear, lastAddedId]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
