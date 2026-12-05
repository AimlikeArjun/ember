import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { calculateBill, roundMoney } from '../core/billing';
import {
  ORDER_STAGES,
  type BillBreakdown,
  type CartItem,
  type ImageKey,
  type MenuItem,
  type Order,
  type PaymentMethodType,
  type PriceUndoEntry,
  type Restaurant,
} from '../core/types';
import { SEED_ORDERS, SEED_RESTAURANTS } from '../data/seed';

const STORAGE_KEY = 'ember_platform_state_v1';

interface PersistedState {
  restaurants: Restaurant[];
  orders: Order[];
  walletBalance: number;
  customerName: string;
  deliveryAddress: string;
}

interface ToastItem {
  id: string;
  message: string;
}

interface EmberContextValue {
  restaurants: Restaurant[];
  orders: Order[];
  cart: CartItem[];
  cartRestaurant: Restaurant | null;
  cartCount: number;
  bill: BillBreakdown;
  couponCode: string;
  walletBalance: number;
  customerName: string;
  deliveryAddress: string;
  priceUndoStack: PriceUndoEntry[];
  toasts: ToastItem[];

  setCouponCode: (code: string) => void;
  setCustomerName: (name: string) => void;
  setDeliveryAddress: (addr: string) => void;

  addToCart: (restaurant: Restaurant, item: MenuItem) => void;
  updateCartQty: (menuItemId: string, delta: number) => void;
  clearCart: () => void;
  reorder: (order: Order) => void;

  placeOrder: (paymentMethod: PaymentMethodType, notes?: string) => Order | null;
  cancelOrder: (orderId: string) => void;
  advanceOrderStage: (orderId: string) => void;
  topUpWallet: (amount: number) => void;

  addRestaurant: (input: {
    name: string;
    cuisine: string;
    area: string;
    etaMinutes: number;
    deliveryFee: number;
    imageKey: ImageKey;
  }) => Restaurant;
  addMenuItem: (
    restaurantId: string,
    input: {
      name: string;
      category: string;
      note: string;
      price: number;
      vegetarian: boolean;
      imageKey: ImageKey;
    },
  ) => void;
  updateItemPrice: (restaurantId: string, menuItemId: string, newPrice: number) => void;
  bulkAdjustPrices: (restaurantId: string, percentDelta: number) => void;
  undoLastPriceChange: () => void;
  toggleItemAvailability: (restaurantId: string, menuItemId: string) => void;
  deleteMenuItem: (restaurantId: string, menuItemId: string) => void;

  pushToast: (message: string) => void;
  resetDemoData: () => void;
}

const EmberContext = createContext<EmberContextValue | null>(null);

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.restaurants) && parsed.restaurants.length > 0 && Array.isArray(parsed.orders)) {
        return {
          restaurants: parsed.restaurants,
          orders: parsed.orders,
          walletBalance: typeof parsed.walletBalance === 'number' ? parsed.walletBalance : 4500,
          customerName: parsed.customerName || 'Arjun',
          deliveryAddress: parsed.deliveryAddress || '14 Residency Road, Richmond Town',
        };
      }
    }
  } catch {
    // Fallback to curated seed
  }
  return {
    restaurants: SEED_RESTAURANTS,
    orders: SEED_ORDERS,
    walletBalance: 4500,
    customerName: 'Arjun',
    deliveryAddress: '14 Residency Road, Richmond Town',
  };
}

const COURIERS = [
  { name: 'Kabir Sharma', rating: 4.9 },
  { name: 'Rohan Mehta', rating: 4.8 },
  { name: 'Aarav Kulkarni', rating: 4.9 },
  { name: 'Vikram Dev', rating: 4.8 },
];

export const EmberProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(loadInitialState, []);

  const [restaurants, setRestaurants] = useState<Restaurant[]>(initial.restaurants);
  const [orders, setOrders] = useState<Order[]>(initial.orders);
  const [walletBalance, setWalletBalance] = useState<number>(initial.walletBalance);
  const [customerName, setCustomerName] = useState<string>(initial.customerName);
  const [deliveryAddress, setDeliveryAddress] = useState<string>(initial.deliveryAddress);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [couponCode, setCouponCode] = useState<string>('');
  const [priceUndoStack, setPriceUndoStack] = useState<PriceUndoEntry[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        restaurants,
        orders,
        walletBalance,
        customerName,
        deliveryAddress,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore private browsing storage quota errors
    }
  }, [restaurants, orders, walletBalance, customerName, deliveryAddress]);

  const pushToast = (message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const cartRestaurant = useMemo(() => {
    if (cart.length === 0) return null;
    return restaurants.find((r) => r.id === cart[0].restaurantId) ?? null;
  }, [cart, restaurants]);

  // Keep cart item prices synchronized with live Restaurant Studio updates
  const syncedCart = useMemo(() => {
    if (!cartRestaurant) return cart;
    return cart.map((ci) => {
      const liveItem = cartRestaurant.menu.find((m) => m.id === ci.menuItemId);
      return liveItem ? { ...ci, unitPrice: liveItem.price, name: liveItem.name } : ci;
    });
  }, [cart, cartRestaurant]);

  const cartCount = useMemo(
    () => syncedCart.reduce((acc, item) => acc + item.quantity, 0),
    [syncedCart],
  );

  const bill = useMemo(
    () => calculateBill(syncedCart, cartRestaurant?.deliveryFee ?? 45, couponCode),
    [syncedCart, cartRestaurant, couponCode],
  );

  const addToCart = (restaurant: Restaurant, item: MenuItem) => {
    if (!item.available) {
      pushToast(`${item.name} is currently unavailable.`);
      return;
    }
    setCart((prev) => {
      const switchingKitchen = prev.length > 0 && prev[0].restaurantId !== restaurant.id;
      const base = switchingKitchen ? [] : prev;
      if (switchingKitchen) {
        pushToast(`Switched bag to ${restaurant.name}`);
      }
      const existing = base.find((c) => c.menuItemId === item.id);
      if (existing) {
        return base.map((c) =>
          c.menuItemId === item.id ? { ...c, quantity: c.quantity + 1 } : c,
        );
      }
      return [
        ...base,
        {
          restaurantId: restaurant.id,
          menuItemId: item.id,
          name: item.name,
          unitPrice: item.price,
          quantity: 1,
          vegetarian: item.vegetarian,
          imageKey: item.imageKey,
        },
      ];
    });
  };

  const updateCartQty = (menuItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.menuItemId === menuItemId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const clearCart = () => {
    setCart([]);
    setCouponCode('');
  };

  const reorder = (order: Order) => {
    const rest = restaurants.find((r) => r.id === order.restaurantId);
    if (!rest) {
      pushToast('Kitchen is no longer listed.');
      return;
    }
    const items: CartItem[] = [];
    for (const oi of order.items) {
      const menuDish = rest.menu.find((m) => m.id === oi.menuItemId) ?? rest.menu[0];
      if (menuDish && menuDish.available) {
        items.push({
          restaurantId: rest.id,
          menuItemId: menuDish.id,
          name: menuDish.name,
          unitPrice: menuDish.price,
          quantity: oi.quantity,
          vegetarian: menuDish.vegetarian,
          imageKey: menuDish.imageKey,
        });
      }
    }
    if (items.length === 0) {
      pushToast('Selected dishes are currently unavailable.');
      return;
    }
    setCart(items);
    setCouponCode('');
    pushToast(`Loaded ${order.restaurantName} into your bag`);
  };

  const placeOrder = (paymentMethod: PaymentMethodType, notes?: string): Order | null => {
    if (!cartRestaurant || syncedCart.length === 0) return null;
    if (paymentMethod === 'Ember Wallet' && walletBalance < bill.grandTotal) {
      pushToast('Insufficient Ember Wallet balance.');
      return null;
    }

    const seq = 2407 + orders.length;
    const id = `EMB-${seq}`;
    const prefix =
      paymentMethod === 'UPI'
        ? 'UPI'
        : paymentMethod === 'Card'
          ? 'CRD'
          : paymentMethod === 'Ember Wallet'
            ? 'WLT'
            : 'COD';
    const courier = COURIERS[orders.length % COURIERS.length];

    const newOrder: Order = {
      id,
      invoiceNumber: `INV-${id}`,
      createdAt: new Date().toISOString(),
      customerName: customerName.trim() || 'Guest',
      deliveryAddress: deliveryAddress.trim() || '14 Residency Road',
      notes: notes?.trim() || undefined,
      restaurantId: cartRestaurant.id,
      restaurantName: cartRestaurant.name,
      items: syncedCart.map((c) => ({
        menuItemId: c.menuItemId,
        name: c.name,
        unitPrice: c.unitPrice,
        quantity: c.quantity,
      })),
      bill,
      status: 'Confirmed',
      paymentMethod,
      transactionId: `TXN-${prefix}-${seq}`,
      courierName: courier.name,
      courierRating: courier.rating,
      etaMinutes: cartRestaurant.etaMinutes,
    };

    if (paymentMethod === 'Ember Wallet') {
      setWalletBalance((prev) => roundMoney(prev - bill.grandTotal));
    }

    setOrders((prev) => [newOrder, ...prev]);
    clearCart();
    pushToast(`Order ${id} confirmed with ${cartRestaurant.name}`);
    return newOrder;
  };

  const cancelOrder = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    if (target.status === 'Delivered' || target.status === 'Cancelled') {
      pushToast('Finalized orders cannot be cancelled.');
      return;
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'Cancelled', etaMinutes: 0 } : o)),
    );
    if (target.paymentMethod !== 'Cash on Delivery') {
      setWalletBalance((prev) => roundMoney(prev + target.bill.grandTotal));
      pushToast(`Order ${orderId} cancelled — ₹${target.bill.grandTotal.toFixed(0)} refunded to Wallet`);
    } else {
      pushToast(`Order ${orderId} cancelled`);
    }
  };

  const advanceOrderStage = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId || o.status === 'Delivered' || o.status === 'Cancelled') return o;
        const idx = ORDER_STAGES.indexOf(o.status);
        const nextStage = ORDER_STAGES[Math.min(idx + 1, ORDER_STAGES.length - 1)];
        const nextEta =
          nextStage === 'Delivered' ? 0 : Math.max(3, o.etaMinutes - 6);
        return { ...o, status: nextStage, etaMinutes: nextEta };
      }),
    );
  };

  const topUpWallet = (amount: number) => {
    if (amount <= 0) return;
    setWalletBalance((prev) => roundMoney(prev + amount));
    pushToast(`Added ₹${amount.toLocaleString('en-IN')} to Ember Wallet`);
  };

  const addRestaurant: EmberContextValue['addRestaurant'] = (input) => {
    const id = `R${101 + restaurants.length}`;
    const created: Restaurant = {
      id,
      name: input.name.trim(),
      cuisine: input.cuisine.trim() || 'Artisan Kitchen',
      area: input.area.trim() || 'Central District',
      rating: 4.8,
      etaMinutes: Math.max(10, input.etaMinutes || 25),
      deliveryFee: Math.max(0, input.deliveryFee || 40),
      imageKey: input.imageKey,
      menu: [],
    };
    setRestaurants((prev) => [created, ...prev]);
    pushToast(`${created.name} added to Ember`);
    return created;
  };

  const addMenuItem: EmberContextValue['addMenuItem'] = (restaurantId, input) => {
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id !== restaurantId) return r;
        const item: MenuItem = {
          id: `M${Date.now().toString().slice(-4)}`,
          name: input.name.trim(),
          category: input.category.trim() || 'Signatures',
          note: input.note.trim() || 'Chef-crafted house specialty',
          price: Math.max(10, roundMoney(input.price)),
          vegetarian: input.vegetarian,
          available: true,
          imageKey: input.imageKey,
        };
        return { ...r, menu: [...r.menu, item] };
      }),
    );
    pushToast(`Added "${input.name.trim()}" to menu`);
  };

  const updateItemPrice = (restaurantId: string, menuItemId: string, newPrice: number) => {
    const clean = Math.max(10, roundMoney(newPrice));
    const rest = restaurants.find((r) => r.id === restaurantId);
    const dish = rest?.menu.find((m) => m.id === menuItemId);
    if (!dish || dish.price === clean) return;

    setPriceUndoStack((prev) => [
      ...prev.slice(-19),
      { restaurantId, menuItemId, previousPrice: dish.price },
    ]);
    setRestaurants((prev) =>
      prev.map((r) =>
        r.id === restaurantId
          ? {
              ...r,
              menu: r.menu.map((m) =>
                m.id === menuItemId ? { ...m, price: clean } : m,
              ),
            }
          : r,
      ),
    );
    pushToast(`Updated ${dish.name} to ₹${clean}`);
  };

  const bulkAdjustPrices = (restaurantId: string, percentDelta: number) => {
    const rest = restaurants.find((r) => r.id === restaurantId);
    if (!rest || rest.menu.length === 0) return;
    const factor = 1 + percentDelta / 100;
    setRestaurants((prev) =>
      prev.map((r) =>
        r.id === restaurantId
          ? {
              ...r,
              menu: r.menu.map((m) => ({
                ...m,
                price: Math.max(20, Math.round((m.price * factor) / 5) * 5),
              })),
            }
          : r,
      ),
    );
    pushToast(
      `Adjusted ${rest.name} prices by ${percentDelta > 0 ? '+' : ''}${percentDelta}%`,
    );
  };

  const undoLastPriceChange = () => {
    if (priceUndoStack.length === 0) return;
    const last = priceUndoStack[priceUndoStack.length - 1];
    setPriceUndoStack((prev) => prev.slice(0, -1));
    setRestaurants((prev) =>
      prev.map((r) =>
        r.id === last.restaurantId
          ? {
              ...r,
              menu: r.menu.map((m) =>
                m.id === last.menuItemId ? { ...m, price: last.previousPrice } : m,
              ),
            }
          : r,
      ),
    );
    pushToast(`Reverted price to ₹${last.previousPrice}`);
  };

  const toggleItemAvailability = (restaurantId: string, menuItemId: string) => {
    setRestaurants((prev) =>
      prev.map((r) =>
        r.id === restaurantId
          ? {
              ...r,
              menu: r.menu.map((m) =>
                m.id === menuItemId ? { ...m, available: !m.available } : m,
              ),
            }
          : r,
      ),
    );
  };

  const deleteMenuItem = (restaurantId: string, menuItemId: string) => {
    setRestaurants((prev) =>
      prev.map((r) =>
        r.id === restaurantId
          ? { ...r, menu: r.menu.filter((m) => m.id !== menuItemId) }
          : r,
      ),
    );
    pushToast('Removed item from menu');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setRestaurants(SEED_RESTAURANTS);
    setOrders(SEED_ORDERS);
    setWalletBalance(4500);
    setCart([]);
    setCouponCode('');
    setPriceUndoStack([]);
    pushToast('Restored curated kitchen catalog');
  };

  return (
    <EmberContext.Provider
      value={{
        restaurants,
        orders,
        cart: syncedCart,
        cartRestaurant,
        cartCount,
        bill,
        couponCode,
        walletBalance,
        customerName,
        deliveryAddress,
        priceUndoStack,
        toasts,
        setCouponCode,
        setCustomerName,
        setDeliveryAddress,
        addToCart,
        updateCartQty,
        clearCart,
        reorder,
        placeOrder,
        cancelOrder,
        advanceOrderStage,
        topUpWallet,
        addRestaurant,
        addMenuItem,
        updateItemPrice,
        bulkAdjustPrices,
        undoLastPriceChange,
        toggleItemAvailability,
        deleteMenuItem,
        pushToast,
        resetDemoData,
      }}
    >
      {children}
    </EmberContext.Provider>
  );
};

export function useEmber(): EmberContextValue {
  const ctx = useContext(EmberContext);
  if (!ctx) throw new Error('useEmber must be used inside EmberProvider');
  return ctx;
}
