// src/contexts/CartContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

// Product type
export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  description?: string;
}

// Cart item type
export interface CartItem extends Product {
  quantity: number;
}

// Cottage type
export interface Cottage {
  id: string;
  name: string;
  location: string;
  capacity: number;
  pricePerNight: number;
  image: string;
  available: boolean;
  amenities: string[];
}

// Booking type
export interface Booking {
  id: string;
  cottageId: string;
  cottageName: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  totalAmount: number;
}

// Order type
export interface Order {
  id: string;
  date: string;
  items: CartItem[];
  total: number;
  status: 'pending' | 'processing' | 'out-for-delivery' | 'completed';
  customerInfo: {
    name: string;
    address: string;
    phone: string;
    email: string;
  };
}

interface CartContextType {
  cart: CartItem[];
  orders: Order[];
  bookings: Booking[];
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  addOrder: (order: Order) => void;
  addBooking: (booking: Booking) => void;
  getCartTotal: () => number;
  getCartItemsCount: () => number;
  getCartQuantityCount: () => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);

  // Fetch cart from backend on mount
  useEffect(() => {
    const fetchCart = async () => {
      try {
        const res = await axios.get('http://localhost:8070/api/cart');
        if (res.data.success) {
          const backendItems = res.data.data.map((item: any) => ({
            id: item.productId._id,
            name: item.productId.name,
            category: item.productId.category,
            price: item.productId.price,
            image: item.productId.image,
            description: item.productId.description || '',
            quantity: item.quantity,
          }));
          setCart(backendItems);
        }
      } catch (error) {
        console.error('Error fetching cart:', error);
      }
    };

    fetchCart();
  }, []);

  // Add product to cart
  const addToCart = async (product: Product) => {
    try {
      await axios.post('http://localhost:8070/api/cart', {
        productId: // support backend objects that use _id
          // @ts-ignore allow either shape
          (product as any)._id || product.id,
        quantity: 1,
      });

      const normalizedId = // prefer _id when provided
        // @ts-ignore
        (product as any)._id || product.id;

      setCart(prevCart => {
        const found = prevCart.find(item => item.id === normalizedId);
        if (found) {
          return prevCart.map(item =>
            item.id === normalizedId ? { ...item, quantity: item.quantity + 1 } : item
          );
        }

        // Normalize product shape for cart storage
        const cartItem = {
          id: normalizedId,
          name: product.name,
          category: product.category,
          price: product.price,
          image: product.image,
          description: product.description || '',
          quantity: 1,
        } as CartItem;

        return [...prevCart, cartItem];
      });
    } catch (error) {
      console.error('Error adding to cart:', error);
    }
  };

  // Remove product from cart
  const removeFromCart = async (productId: string) => {
    try {
      const cartItem = cart.find(item => item.id === productId);
      if (!cartItem) return;

      await axios.delete(`http://localhost:8070/api/cart/${cartItem.id}`);
      setCart(prevCart => prevCart.filter(item => item.id !== productId));
    } catch (error) {
      console.error('Error removing from cart:', error);
    }
  };

  // Update quantity
  const updateQuantity = async (productId: string, quantity: number) => {
    const cartItem = cart.find(item => item.id === productId);
    if (!cartItem) return;

    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    try {
      await axios.put(`http://localhost:8070/api/cart/${cartItem.id}`, { quantity });
      setCart(prevCart =>
        prevCart.map(item =>
          item.id === productId ? { ...item, quantity } : item
        )
      );
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  };

  // ✅ Clear cart
  const clearCart = () => {
    setCart([]);
  };

  const addOrder = (order: Order) => {
    setOrders(prevOrders => [...prevOrders, order]);
    clearCart();
  };

  const addBooking = (booking: Booking) => {
    setBookings(prevBookings => [...prevBookings, booking]);
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const getCartItemsCount = () => {
    return cart.length;
  };

  const getCartQuantityCount = () => {
    return cart.reduce((count, item) => count + item.quantity, 0);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        orders,
        bookings,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        addOrder,
        addBooking,
        getCartTotal,
        getCartItemsCount,
        getCartQuantityCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
