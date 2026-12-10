import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { storeRepository, type CouponValidationResult } from "@/services/storeRepository";
import { isSupabaseConfigured } from "@/lib/supabase";
import type {
  CartItem,
  Category,
  Coupon,
  Order,
  OrderCustomer,
  OrderStatus,
  PerfumeProduct,
  ProductReview,
  StoreConfig,
  StoreSnapshot,
} from "@/types/store";

const THEME_OVERRIDE_KEY = "perfume_store_theme_override";

interface StoreContextValue {
  isLoading: boolean;
  config: StoreConfig;
  categories: Category[];
  products: PerfumeProduct[];
  orders: Order[];
  coupons: Coupon[];
  reviews: ProductReview[];
  wishlist: string[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => boolean;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  theme: "dark" | "light";
  toggleTheme: () => void;
  setTheme: (theme: "dark" | "light") => void;
  addToCart: (item: CartItem) => void;
  updateCartQty: (productId: string, variantId: string, quantity: number) => void;
  removeFromCart: (productId: string, variantId: string) => void;
  clearCart: () => void;
  updateConfig: (patch: Partial<StoreConfig>) => Promise<StoreConfig>;
  createCategory: (input: Omit<Category, "id" | "createdAt">) => Promise<Category>;
  updateCategory: (
    id: string,
    patch: Partial<Omit<Category, "id" | "createdAt">>
  ) => Promise<Category | null>;
  deleteCategory: (id: string) => Promise<void>;
  createProduct: (
    input: Omit<PerfumeProduct, "id" | "createdAt" | "updatedAt">
  ) => Promise<PerfumeProduct>;
  updateProduct: (
    id: string,
    patch: Partial<Omit<PerfumeProduct, "id" | "createdAt">>
  ) => Promise<PerfumeProduct | null>;
  deleteProduct: (id: string) => Promise<void>;
  createCoupon: (
    input: Omit<Coupon, "id" | "usageCount" | "createdAt">
  ) => Promise<Coupon>;
  updateCoupon: (
    id: string,
    patch: Partial<Omit<Coupon, "id" | "createdAt">>
  ) => Promise<Coupon | null>;
  deleteCoupon: (id: string) => Promise<void>;
  validateCoupon: (code: string, subtotal: number) => CouponValidationResult;
  validateCouponAsync: (
    code: string,
    subtotal: number
  ) => Promise<CouponValidationResult>;
  trackOrder: (orderNumber: string, phone: string) => Promise<Order | null>;
  createReview: (
    input: Omit<ProductReview, "id" | "approved" | "createdAt">
  ) => Promise<ProductReview>;
  approveReview: (id: string, approved: boolean) => Promise<void>;
  deleteReview: (id: string) => Promise<void>;
  placeOrder: (
    customer: OrderCustomer,
    options?: {
      couponCode?: string;
      giftWrap?: { enabled: boolean; message?: string };
    }
  ) => Promise<Order>;
  updateOrderStatus: (id: string, status: OrderStatus) => Promise<Order | null>;
  deleteOrder: (id: string) => Promise<void>;
  exportBackup: () => string;
  importBackup: (json: string) => Promise<StoreSnapshot>;
  resetStore: () => Promise<void>;
  refreshFromDatabase: () => Promise<boolean>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<StoreSnapshot>(() =>
    storeRepository.getSnapshotSync()
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    storeRepository.getCartSync()
  );
  const [wishlist, setWishlist] = useState<string[]>(() =>
    storeRepository.getWishlistSync()
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);

  const [theme, setThemeState] = useState<"dark" | "light">(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(THEME_OVERRIDE_KEY);
      if (saved === "dark" || saved === "light") return saved;
    }
    return storeRepository.getSnapshotSync().config.defaultTheme;
  });

  useEffect(() => {
    return storeRepository.subscribe(() => {
      setSnapshot(storeRepository.getSnapshotSync());
      setCart(storeRepository.getCartSync());
      setWishlist(storeRepository.getWishlistSync());
    });
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }
    let active = true;
    setIsLoading(true);
    storeRepository
      .refreshFromDatabase()
      .catch(() => {
        // Keep cached state resilient if network is temporarily unavailable
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    document.title = snapshot.config.storeName
      ? `${snapshot.config.storeName} — ${snapshot.config.tagline}`
      : "ريزان";
  }, [snapshot.config.storeName, snapshot.config.tagline]);

  const setTheme = useCallback((next: "dark" | "light") => {
    setThemeState(next);
    window.localStorage.setItem(THEME_OVERRIDE_KEY, next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      window.localStorage.setItem(THEME_OVERRIDE_KEY, next);
      return next;
    });
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist]
  );

  const toggleWishlist = useCallback((productId: string) => {
    const current = storeRepository.getWishlistSync();
    const exists = current.includes(productId);
    const next = exists
      ? current.filter((id) => id !== productId)
      : [...current, productId];
    storeRepository.saveWishlist(next);
    return !exists;
  }, []);

  const addToCart = useCallback((item: CartItem) => {
    const current = storeRepository.getCartSync();
    const existingIndex = current.findIndex(
      (c) => c.productId === item.productId && c.variantId === item.variantId
    );
    let next: CartItem[];
    if (existingIndex >= 0) {
      next = current.map((c, idx) =>
        idx === existingIndex
          ? { ...c, quantity: c.quantity + item.quantity }
          : c
      );
    } else {
      next = [...current, item];
    }
    storeRepository.saveCart(next);
  }, []);

  const updateCartQty = useCallback(
    (productId: string, variantId: string, quantity: number) => {
      const current = storeRepository.getCartSync();
      const next =
        quantity <= 0
          ? current.filter(
              (c) => !(c.productId === productId && c.variantId === variantId)
            )
          : current.map((c) =>
              c.productId === productId && c.variantId === variantId
                ? { ...c, quantity }
                : c
            );
      storeRepository.saveCart(next);
    },
    []
  );

  const removeFromCart = useCallback((productId: string, variantId: string) => {
    const current = storeRepository.getCartSync();
    storeRepository.saveCart(
      current.filter(
        (c) => !(c.productId === productId && c.variantId === variantId)
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    storeRepository.saveCart([]);
  }, []);

  const placeOrder = useCallback(
    async (
      customer: OrderCustomer,
      options?: {
        couponCode?: string;
        giftWrap?: { enabled: boolean; message?: string };
      }
    ) => {
      const currentCart = storeRepository.getCartSync();
      if (currentCart.length === 0) {
        throw new Error("السلة فارغة");
      }
      const order = await storeRepository.createOrder(
        customer,
        currentCart,
        options
      );
      storeRepository.saveCart([]);
      return order;
    },
    []
  );

  const updateConfig = useCallback(async (patch: Partial<StoreConfig>) => {
    const updated = await storeRepository.updateConfig(patch);
    if (patch.defaultTheme) {
      setThemeState(patch.defaultTheme);
      window.localStorage.setItem(THEME_OVERRIDE_KEY, patch.defaultTheme);
    }
    return updated;
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  return (
    <StoreContext.Provider
      value={{
        isLoading,
        config: snapshot.config,
        categories: snapshot.categories,
        products: snapshot.products,
        orders: snapshot.orders,
        coupons: snapshot.coupons,
        reviews: snapshot.reviews,
        wishlist,
        isWishlisted,
        toggleWishlist,
        cart,
        cartCount,
        cartSubtotal,
        cartOpen,
        setCartOpen,
        theme,
        toggleTheme,
        setTheme,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        updateConfig,
        createCategory: (input) => storeRepository.createCategory(input),
        updateCategory: (id, patch) => storeRepository.updateCategory(id, patch),
        deleteCategory: (id) => storeRepository.deleteCategory(id),
        createProduct: (input) => storeRepository.createProduct(input),
        updateProduct: (id, patch) => storeRepository.updateProduct(id, patch),
        deleteProduct: (id) => storeRepository.deleteProduct(id),
        createCoupon: (input) => storeRepository.createCoupon(input),
        updateCoupon: (id, patch) => storeRepository.updateCoupon(id, patch),
        deleteCoupon: (id) => storeRepository.deleteCoupon(id),
        validateCoupon: (code, subtotal) =>
          storeRepository.validateCoupon(code, subtotal),
        validateCouponAsync: (code, subtotal) =>
          storeRepository.validateCouponAsync(code, subtotal),
        trackOrder: (orderNumber, phone) =>
          storeRepository.trackOrder(orderNumber, phone),
        createReview: (input) => storeRepository.createReview(input),
        approveReview: (id, approved) =>
          storeRepository.approveReview(id, approved),
        deleteReview: (id) => storeRepository.deleteReview(id),
        placeOrder,
        updateOrderStatus: (id, status) =>
          storeRepository.updateOrderStatus(id, status),
        deleteOrder: (id) => storeRepository.deleteOrder(id),
        exportBackup: () => storeRepository.exportJson(),
        importBackup: (json) => storeRepository.importJson(json),
        resetStore: () => storeRepository.resetAll(),
        refreshFromDatabase: () => storeRepository.refreshFromDatabase(),
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
