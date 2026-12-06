"use client";

import Link from "next/link";
import {
  ChevronDown,
  MapPin,
  Menu,
  PackageSearch,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  User,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { DHAKA_DELIVERY_AREAS } from "@/lib/constants";
import { formatBDT } from "@/lib/format";
import type { Profile } from "@/types/database";

interface HeaderProps {
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  onOpenMobileCategories?: () => void;
  showSearchAndCategories?: boolean;
  userProfile?: Profile | null;
  userEmail?: string | null;
}

export function Header({
  searchQuery = "",
  onSearchChange,
  onOpenMobileCategories,
  showSearchAndCategories = true,
  userProfile = null,
  userEmail = null,
}: HeaderProps) {
  const {
    itemCount,
    subtotal,
    deliveryArea,
    setDeliveryArea,
    openBag,
    isHydrated,
  } = useCart();

  const isAdmin = userProfile?.role === "admin";
  const isLoggedIn = Boolean(userEmail || userProfile);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1440px] px-3 sm:px-5 lg:px-6">
        <div className="flex h-16 items-center justify-between gap-2 sm:gap-4">
          {/* Left: Mobile Drawer Trigger + Brand Logo */}
          <div className="flex items-center gap-2 sm:gap-3">
            {showSearchAndCategories && onOpenMobileCategories && (
              <button
                type="button"
                onClick={onOpenMobileCategories}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-emerald-300 hover:bg-[#DCFCE7] hover:text-[#15803D] lg:hidden"
                aria-label="Open vegetable categories"
              >
                <Menu className="h-5 w-5" />
              </button>
            )}

            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-xl py-1 pr-1 transition hover:opacity-90"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16A34A] text-white shadow-sm">
                <Sprout className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-extrabold tracking-tight text-slate-900">
                    Shotej
                  </span>
                  <span className="hidden rounded-md bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-bold text-[#15803D] sm:inline-block">
                    সতেজ
                  </span>
                </div>
                <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
                  Fresh Dhaka Vegetables
                </p>
              </div>
            </Link>
          </div>

          {/* Center: Instant Debounced Search Bar (Desktop) */}
          {showSearchAndCategories && onSearchChange && (
            <div className="hidden max-w-xl flex-1 md:block">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search vegetables (e.g. Alu, Peyaj, Tomato, Shak, Lau)..."
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#16A34A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Right: Area Selector, Track Order, Account/Admin, Bag Button */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <div className="relative hidden sm:block">
              <MapPin className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#16A34A]" />
              <select
                value={deliveryArea}
                onChange={(e) => setDeliveryArea(e.target.value)}
                aria-label="Select Dhaka delivery area"
                className="h-9 cursor-pointer appearance-none rounded-xl border border-emerald-200 bg-[#DCFCE7]/50 pl-7 pr-7 text-xs font-semibold text-[#15803D] transition hover:bg-[#DCFCE7] focus:border-[#16A34A] focus:outline-none"
              >
                {DHAKA_DELIVERY_AREAS.map((area) => (
                  <option key={area} value={area}>
                    Dhaka: {area}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#15803D]" />
            </div>

            <Link
              href="/track-order"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-[#F8FAFC] hover:text-[#15803D] sm:px-3"
            >
              <PackageSearch className="h-4 w-4 text-[#16A34A]" />
              <span className="hidden lg:inline">Track Order</span>
            </Link>

            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-[#DCFCE7] px-2.5 text-xs font-semibold text-[#15803D] transition hover:bg-emerald-200/70 sm:px-3"
              >
                <ShieldCheck className="h-4 w-4" />
                <span className="hidden xl:inline">Admin</span>
              </Link>
            )}

            <Link
              href={isLoggedIn ? "/account" : "/login"}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-[#F8FAFC] hover:text-[#15803D] sm:px-3"
            >
              <User className="h-4 w-4 text-slate-600" />
              <span className="hidden md:inline">
                {isLoggedIn
                  ? userProfile?.full_name?.split(" ")[0] || "Account"
                  : "Login"}
              </span>
            </Link>

            <button
              type="button"
              onClick={openBag}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#16A34A] px-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#15803D] sm:h-10 sm:px-3.5 sm:text-sm"
              aria-label="Open shopping bag"
            >
              <div className="relative">
                <ShoppingBag className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                {isHydrated && itemCount > 0 && (
                  <span className="absolute -right-2 -top-2 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-white px-1 text-[10px] font-extrabold text-[#15803D]">
                    {itemCount}
                  </span>
                )}
              </div>
              <span className="tabular-nums">
                {isHydrated ? formatBDT(subtotal) : "৳0"}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search & Area Bar */}
        {showSearchAndCategories && onSearchChange && (
          <div className="flex items-center gap-2 pb-3 md:hidden">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search Alu, Peyaj, Shak, Lau..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#16A34A] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="relative sm:hidden">
              <select
                value={deliveryArea}
                onChange={(e) => setDeliveryArea(e.target.value)}
                aria-label="Select Dhaka delivery area"
                className="h-9 max-w-[126px] cursor-pointer appearance-none rounded-xl border border-emerald-200 bg-[#DCFCE7]/60 pl-2.5 pr-6 text-xs font-semibold text-[#15803D] focus:outline-none"
              >
                {DHAKA_DELIVERY_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#15803D]" />
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
