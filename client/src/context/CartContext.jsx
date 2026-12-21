import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    const saved = localStorage.getItem('campusplus_cart');
    return saved ? JSON.parse(saved) : [];
  });

  const [pickupTime, setPickupTime] = useState('Now (10 mins)');
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('campusplus_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  const getMaxStock = (item) => {
    if (typeof item?.availableQuantity === 'number') return Math.max(0, item.availableQuantity);
    if (typeof item?.availableStock === 'number') return Math.max(0, item.availableStock);
    return 99;
  };

  const addToCart = (item, quantity = 1) => {
    const maxStock = getMaxStock(item);
    if (maxStock <= 0) return;

    setCartItems((prev) => {
      const existing = prev.find((i) => i._id === item._id);
      if (existing) {
        const nextQty = Math.min(maxStock, existing.quantity + quantity);
        return prev.map((i) =>
          i._id === item._id ? { ...i, quantity: nextQty } : i
        );
      }
      return [...prev, { ...item, quantity: Math.min(maxStock, quantity) }];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (itemId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    setCartItems((prev) =>
      prev.map((i) => {
        if (i._id !== itemId) return i;
        const maxStock = getMaxStock(i);
        return { ...i, quantity: Math.min(maxStock, quantity) };
      })
    );
  };

  const removeFromCart = (itemId) => {
    setCartItems((prev) => prev.filter((i) => i._id !== itemId));
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = 0;
  const trayLevy = 0;
  const totalAmount = Math.max(0, subtotal + trayLevy);
  const totalItemsCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        pickupTime,
        setPickupTime,
        subtotal,
        discount,
        trayLevy,
        totalAmount,
        totalItemsCount,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
export default CartContext;
