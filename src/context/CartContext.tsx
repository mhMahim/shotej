"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  DHAKA_DELIVERY_AREAS,
  FREE_DELIVERY_THRESHOLD,
  STANDARD_DELIVERY_FEE,
} from "@/lib/constants";
import { roundMoney, roundQty } from "@/lib/pack-options";
import type { CartItem, Product } from "@/types/database";

const CART_STORAGE_KEY = "shotej_cart_items_v1";
const AREA_STORAGE_KEY = "shotej_delivery_area_v1";

interface CartContextValue {
  items: CartItem[];
  deliveryArea: string;
  isBagOpen: boolean;
  isHydrated: boolean;
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  amountForFreeDelivery: number;
  freeDeliveryProgress: number;
  addItem: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  syncCatalogProducts: (products: Product[]) => void;
  setDeliveryArea: (area: string) => void;
  openBag: () => void;
  closeBag: () => void;
  toggleBag: () => void;
  getItemQuantity: (productId: string) => number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

const EMPTY_ITEMS: CartItem[] = [];
const DEFAULT_AREA: string = DHAKA_DELIVERY_AREAS[0];

const storeListeners = new Set<() => void>();
let cachedItemsRaw: string | null = null;
let cachedItemsParsed: CartItem[] = EMPTY_ITEMS;
let cachedAreaRaw: string | null = null;

function notifyListeners() {
  storeListeners.forEach((listener) => listener());
}

function subscribeStore(listener: () => void) {
  storeListeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === CART_STORAGE_KEY ||
      event.key === AREA_STORAGE_KEY ||
      event.key === null
    ) {
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    storeListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getItemsSnapshot(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedItemsRaw) {
      return cachedItemsParsed;
    }
    cachedItemsRaw = raw;
    if (!raw) {
      cachedItemsParsed = EMPTY_ITEMS;
      return cachedItemsParsed;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      cachedItemsParsed = parsed.filter(
        (entry): entry is CartItem =>
          Boolean(entry) &&
          typeof entry.productId === "string" &&
          typeof entry.quantity === "number" &&
          entry.quantity > 0
      );
      return cachedItemsParsed;
    }
  } catch {
    // Ignore storage read errors
  }
  cachedItemsParsed = EMPTY_ITEMS;
  return cachedItemsParsed;
}

function getServerItemsSnapshot(): CartItem[] {
  return EMPTY_ITEMS;
}

function writeItemsStorage(nextItems: CartItem[]) {
  try {
    const serialized = JSON.stringify(nextItems);
    cachedItemsRaw = serialized;
    cachedItemsParsed = nextItems;
    window.localStorage.setItem(CART_STORAGE_KEY, serialized);
  } catch {
    cachedItemsParsed = nextItems;
  }
  notifyListeners();
}

function getAreaSnapshot(): string {
  try {
    const raw = window.localStorage.getItem(AREA_STORAGE_KEY);
    if (raw) {
      cachedAreaRaw = raw;
      return raw;
    }
  } catch {
    // Ignore storage read errors
  }
  return cachedAreaRaw || DEFAULT_AREA;
}

function getServerAreaSnapshot(): string {
  return DEFAULT_AREA;
}

function writeAreaStorage(area: string) {
  cachedAreaRaw = area;
  try {
    window.localStorage.setItem(AREA_STORAGE_KEY, area);
  } catch {
    // Ignore storage write errors
  }
  notifyListeners();
}

const emptyHydrationSubscribe = () => () => {};

export function getEffectivePrice(
  product: Pick<Product, "price" | "discount_price">
): number {
  if (
    product.discount_price !== null &&
    product.discount_price !== undefined &&
    product.discount_price >= 0 &&
    product.discount_price < product.price
  ) {
    return product.discount_price;
  }
  return product.price;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(
    subscribeStore,
    getItemsSnapshot,
    getServerItemsSnapshot
  );
  const deliveryArea = useSyncExternalStore(
    subscribeStore,
    getAreaSnapshot,
    getServerAreaSnapshot
  );
  const isHydrated = useSyncExternalStore(
    emptyHydrationSubscribe,
    () => true,
    () => false
  );
  const [isBagOpen, setIsBagOpen] = useState(false);

  const addItem = useCallback((product: Product, quantity = 1) => {
    const cleanStep = roundQty(quantity);
    if (product.stock_quantity <= 0 || cleanStep <= 0) return;

    const prev = getItemsSnapshot();
    const existing = prev.find((i) => i.productId === product.id);
    const effectivePrice = getEffectivePrice(product);

    if (existing) {
      const nextQty = roundQty(
        Math.min(product.stock_quantity, existing.quantity + cleanStep)
      );
      writeItemsStorage(
        prev.map((i) =>
          i.productId === product.id
            ? {
                ...i,
                name: product.name,
                unitLabel: product.unit_label,
                weightTolerance: product.weight_tolerance,
                price: product.price,
                discountPrice: product.discount_price,
                effectivePrice,
                imageUrl: product.image_url,
                stockQuantity: product.stock_quantity,
                quantity: nextQty,
              }
            : i
        )
      );
      return;
    }

    writeItemsStorage([
      ...prev,
      {
        productId: product.id,
        name: product.name,
        slug: product.slug,
        unitLabel: product.unit_label,
        weightTolerance: product.weight_tolerance,
        price: product.price,
        discountPrice: product.discount_price,
        effectivePrice,
        imageUrl: product.image_url,
        stockQuantity: product.stock_quantity,
        quantity: roundQty(Math.min(product.stock_quantity, cleanStep)),
      },
    ]);
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    const prev = getItemsSnapshot();
    const cleanQty = roundQty(quantity);
    if (cleanQty <= 0) {
      writeItemsStorage(prev.filter((i) => i.productId !== productId));
      return;
    }
    writeItemsStorage(
      prev.map((i) => {
        if (i.productId !== productId) return i;
        const maxQty = i.stockQuantity > 0 ? i.stockQuantity : cleanQty;
        return { ...i, quantity: roundQty(Math.min(maxQty, cleanQty)) };
      })
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    const prev = getItemsSnapshot();
    writeItemsStorage(prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    writeItemsStorage([]);
  }, []);

  const syncCatalogProducts = useCallback((products: Product[]) => {
    if (!products.length) return;
    const prev = getItemsSnapshot();
    if (prev.length === 0) return;

    const byId = new Map(products.map((p) => [p.id, p]));
    const next = prev
      .map((item) => {
        const fresh = byId.get(item.productId);
        if (!fresh || !fresh.is_active || fresh.stock_quantity <= 0) {
          return null;
        }
        const effectivePrice = getEffectivePrice(fresh);
        return {
          ...item,
          name: fresh.name,
          unitLabel: fresh.unit_label,
          weightTolerance: fresh.weight_tolerance,
          price: fresh.price,
          discountPrice: fresh.discount_price,
          effectivePrice,
          imageUrl: fresh.image_url,
          stockQuantity: fresh.stock_quantity,
          quantity: roundQty(Math.min(item.quantity, fresh.stock_quantity)),
        };
      })
      .filter((item): item is CartItem => item !== null);

    if (JSON.stringify(next) !== JSON.stringify(prev)) {
      writeItemsStorage(next);
    }
  }, []);

  const setDeliveryArea = useCallback((area: string) => {
    writeAreaStorage(area);
  }, []);

  const openBag = useCallback(() => setIsBagOpen(true), []);
  const closeBag = useCallback(() => setIsBagOpen(false), []);
  const toggleBag = useCallback(() => setIsBagOpen((o) => !o), []);

  const getItemQuantity = useCallback(
    (productId: string) =>
      items.find((i) => i.productId === productId)?.quantity ?? 0,
    [items]
  );

  const metrics = useMemo(() => {
    const itemCount = items.length;
    const subtotal = roundMoney(
      items.reduce((sum, i) => sum + i.effectivePrice * i.quantity, 0)
    );
    const deliveryFee =
      subtotal === 0
        ? 0
        : subtotal >= FREE_DELIVERY_THRESHOLD
        ? 0
        : STANDARD_DELIVERY_FEE;
    const totalAmount = roundMoney(subtotal + deliveryFee);
    const amountForFreeDelivery = roundMoney(
      Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal)
    );
    const freeDeliveryProgress = Math.min(
      100,
      Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100)
    );

    return {
      itemCount,
      subtotal,
      deliveryFee,
      totalAmount,
      amountForFreeDelivery,
      freeDeliveryProgress,
    };
  }, [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      deliveryArea,
      isBagOpen,
      isHydrated,
      ...metrics,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      syncCatalogProducts,
      setDeliveryArea,
      openBag,
      closeBag,
      toggleBag,
      getItemQuantity,
    }),
    [
      items,
      deliveryArea,
      isBagOpen,
      isHydrated,
      metrics,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      syncCatalogProducts,
      setDeliveryArea,
      openBag,
      closeBag,
      toggleBag,
      getItemQuantity,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
