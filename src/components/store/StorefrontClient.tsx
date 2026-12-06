"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Banknote,
  Info,
  SearchX,
  ShoppingBag,
  Sprout,
} from "lucide-react";
import { getEffectivePrice, useCart } from "@/context/CartContext";
import { matchesProductSearch } from "@/data/seed-catalog";
import { DHAKA_DELIVERY_AREAS } from "@/lib/constants";
import { formatBDT } from "@/lib/format";
import type { Category, Product, Profile } from "@/types/database";
import { CategorySidebar } from "./CategorySidebar";
import {
  FreshnessHero,
  type QuickFilter,
  type SortOption,
} from "./FreshnessHero";
import { Header } from "./Header";
import { ProductCard, ProductQuickViewModal } from "./ProductCard";

interface StorefrontClientProps {
  categories: Category[];
  products: Product[];
  isUsingFallback: boolean;
  configNote?: string;
  userProfile: Profile | null;
  userEmail: string | null;
  authError?: string | null;
}

export function StorefrontClient({
  categories,
  products,
  isUsingFallback,
  configNote,
  userProfile,
  userEmail,
  authError,
}: StorefrontClientProps) {
  const {
    deliveryArea,
    syncCatalogProducts,
    itemCount,
    subtotal,
    openBag,
    isHydrated,
  } = useCart();

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null
  );
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileCategoriesOpen, setIsMobileCategoriesOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  // Debounce search input (180ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 180);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Keep persisted cart item prices & stock synchronized with live DB catalog
  useEffect(() => {
    syncCatalogProducts(products);
  }, [products, syncCatalogProducts]);

  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const countsByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      counts[p.category_id] = (counts[p.category_id] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    let list = products.filter((product) => {
      if (selectedCategoryId && product.category_id !== selectedCategoryId) {
        return false;
      }

      if (!matchesProductSearch(product, debouncedSearch)) {
        return false;
      }

      const effective = getEffectivePrice(product);
      if (quickFilter === "fresh" && !product.is_fresh_today) return false;
      if (quickFilter === "offers" && !(effective < product.price)) {
        return false;
      }
      if (quickFilter === "under50" && effective >= 50) return false;

      return true;
    });

    if (sortBy === "price_asc") {
      list = [...list].sort(
        (a, b) => getEffectivePrice(a) - getEffectivePrice(b)
      );
    } else if (sortBy === "price_desc") {
      list = [...list].sort(
        (a, b) => getEffectivePrice(b) - getEffectivePrice(a)
      );
    }

    return list;
  }, [products, selectedCategoryId, debouncedSearch, quickFilter, sortBy]);

  const activeCategoryName = selectedCategoryId
    ? categoryNameMap.get(selectedCategoryId) ?? "Selected Category"
    : "All Fresh Vegetables";

  const handleResetFilters = () => {
    setSelectedCategoryId(null);
    setSearchInput("");
    setDebouncedSearch("");
    setQuickFilter("all");
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Header
        searchQuery={searchInput}
        onSearchChange={setSearchInput}
        onOpenMobileCategories={() => setIsMobileCategoriesOpen(true)}
        userProfile={userProfile}
        userEmail={userEmail}
      />

      {/* Optional Notices */}
      {(authError === "admin_required" ||
        authError === "db_permissions" ||
        (isUsingFallback && configNote)) && (
        <div className="mx-auto w-full max-w-[1440px] px-3 pt-3 sm:px-5 lg:px-6">
          {authError === "db_permissions" && (
            <div className="mb-2 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>
                Supabase database permissions (GRANTs on public tables) are
                missing. Re-run the latest supabase/schema.sql in Supabase SQL
                Editor.
              </span>
            </div>
          )}
          {authError === "admin_required" && (
            <div className="mb-2 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>
                Admin access required. Sign in with an administrator account to
                open the Admin Panel.
              </span>
            </div>
          )}
          {isUsingFallback && configNote && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-[#DCFCE7]/70 px-4 py-2.5 text-xs font-medium text-[#15803D]">
              <Info className="h-4 w-4 shrink-0 text-[#16A34A]" />
              <span>{configNote}</span>
            </div>
          )}
        </div>
      )}

      {/* Main Content Layout: Left Sidebar + Right Product Catalog */}
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 gap-5 px-3 py-4 sm:px-5 sm:py-5 lg:px-6">
        <CategorySidebar
          categories={categories}
          countsByCategory={countsByCategory}
          totalProductCount={products.length}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed((c) => !c)}
          isMobileOpen={isMobileCategoriesOpen}
          onCloseMobile={() => setIsMobileCategoriesOpen(false)}
        />

        <div className="min-w-0 flex-1 space-y-5">
          <FreshnessHero
            deliveryArea={deliveryArea}
            quickFilter={quickFilter}
            onQuickFilterChange={setQuickFilter}
            sortBy={sortBy}
            onSortChange={setSortBy}
            resultCount={filteredProducts.length}
          />

          {/* Mobile Quick Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:hidden">
            <button
              type="button"
              onClick={() => setSelectedCategoryId(null)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                selectedCategoryId === null
                  ? "bg-[#16A34A] text-white"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              All ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCategoryId === cat.id
                    ? "bg-[#16A34A] text-white"
                    : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                {cat.name.split(" (")[0]} ({countsByCategory[cat.id] ?? 0})
              </button>
            ))}
          </div>

          {/* Active Section Heading */}
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              {activeCategoryName}
              {debouncedSearch.trim() && (
                <span className="ml-2 text-sm font-medium text-slate-500">
                  matching &ldquo;{debouncedSearch.trim()}&rdquo;
                </span>
              )}
            </h2>
            {(selectedCategoryId ||
              debouncedSearch ||
              quickFilter !== "all") && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-[#16A34A] hover:text-[#15803D]"
              >
                Reset filters
              </button>
            )}
          </div>

          {/* Responsive 2-to-5 Column Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#16A34A]">
                <SearchX className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                No matching vegetables found
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Try searching by Banglish or English names like &ldquo;Alu&rdquo;,
                &ldquo;Peyaj&rdquo;, &ldquo;Shak&rdquo;, or clear active filters.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#15803D]"
              >
                Show All Fresh Vegetables
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Mobile Floating Bag Bar */}
      {isHydrated && itemCount > 0 && (
        <div className="sticky bottom-3 z-30 mx-auto w-full max-w-md px-4 md:hidden">
          <button
            type="button"
            onClick={openBag}
            className="flex w-full items-center justify-between rounded-2xl bg-[#16A34A] px-4 py-3 text-white shadow-xl shadow-emerald-900/20 transition active:scale-[0.99]"
          >
            <span className="flex items-center gap-2 text-xs font-bold">
              <ShoppingBag className="h-4 w-4" />
              {itemCount} {itemCount === 1 ? "item" : "items"} in Bag
            </span>
            <span className="text-sm font-extrabold">
              {formatBDT(subtotal)} • View Bag
            </span>
          </button>
        </div>
      )}

      {/* Clean Footer */}
      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#16A34A] text-white">
                <Sprout className="h-4 w-4" />
              </div>
              <span className="text-base font-extrabold text-slate-900">
                Shotej (সতেজ)
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Bangladesh&apos;s fresh vegetable delivery service. Morning-harvested
              produce delivered in 1–2 hours with 100% Cash on Delivery.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Dhaka Delivery Zones
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              {DHAKA_DELIVERY_AREAS.join(" • ")}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Customer Links
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs font-medium text-slate-600">
              <li>
                <Link href="/track-order" className="hover:text-[#16A34A]">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-[#16A34A]">
                  COD Checkout
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#16A34A]">
                  Sign In / Register
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Payment Promise
            </h4>
            <div className="mt-2 inline-flex items-center gap-2 rounded-xl bg-[#DCFCE7] px-3 py-2 text-xs font-semibold text-[#15803D]">
              <Banknote className="h-4 w-4" />
              100% Cash on Delivery Only
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Free delivery on orders ৳500+. Flat ৳40 delivery under ৳500.
            </p>
          </div>
        </div>
      </footer>

      <ProductQuickViewModal
        product={quickViewProduct}
        categoryName={
          quickViewProduct
            ? categoryNameMap.get(quickViewProduct.category_id)
            : undefined
        }
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
