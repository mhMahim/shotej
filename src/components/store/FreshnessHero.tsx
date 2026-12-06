"use client";

import { Banknote, Clock, Scale, Sparkles } from "lucide-react";

export type QuickFilter = "all" | "fresh" | "offers" | "under50";
export type SortOption = "featured" | "price_asc" | "price_desc";

interface FreshnessHeroProps {
  deliveryArea: string;
  quickFilter: QuickFilter;
  onQuickFilterChange: (filter: QuickFilter) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  resultCount: number;
}

export function FreshnessHero({
  deliveryArea,
  quickFilter,
  onQuickFilterChange,
  sortBy,
  onSortChange,
  resultCount,
}: FreshnessHeroProps) {
  const filterPills: { id: QuickFilter; label: string }[] = [
    { id: "all", label: "All Vegetables" },
    { id: "fresh", label: "Fresh Today" },
    { id: "offers", label: "Today's Offers" },
    { id: "under50", label: "Under ৳50" },
  ];

  return (
    <div className="space-y-4">
      {/* Compact Freshness Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-[#15803D] via-[#16A34A] to-emerald-600 p-4 text-white shadow-sm sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-[#DCFCE7]/15 blur-xl" />

        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#DCFCE7] backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" />
              <span>DHAKA FARM-TO-KITCHEN • {deliveryArea.toUpperCase()}</span>
            </div>

            <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-2xl">
              Morning-Harvested Fresh Vegetables • Delivered in 1–2 Hours •
              100% Cash on Delivery
            </h1>
            <p className="max-w-2xl text-xs text-emerald-50/90 sm:text-sm">
              Hand-sorted daily from Savar, Bogura & Pabna farms. Exact weight
              guarantees and zero prepayment—pay cash only after checking your
              basket.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 sm:flex-col sm:items-end">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#15803D] shadow-xs">
              <Banknote className="h-4 w-4 text-[#16A34A]" />
              Cash on Delivery Only
            </span>
            <div className="flex items-center gap-2 text-[11px] font-medium text-emerald-50">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                1–2 hr express
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Scale className="h-3.5 w-3.5" />
                Honest ± weight
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Pills + Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterPills.map((pill) => {
            const active = quickFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => onQuickFilterChange(pill.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#DCFCE7] text-[#15803D] ring-1 ring-[#16A34A]/40"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:text-[#15803D]"
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 text-xs text-slate-500">
          <span className="font-medium">
            {resultCount} {resultCount === 1 ? "vegetable" : "vegetables"}
          </span>
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            aria-label="Sort vegetables"
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-[#16A34A] focus:outline-none"
          >
            <option value="featured">Sort: Fresh &amp; Popular</option>
            <option value="price_asc">Price: Low to High (৳)</option>
            <option value="price_desc">Price: High to Low (৳)</option>
          </select>
        </div>
      </div>
    </div>
  );
}
