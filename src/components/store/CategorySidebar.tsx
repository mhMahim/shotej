"use client";

import {
  Banknote,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Truck,
  X,
} from "lucide-react";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import type { Category } from "@/types/database";

interface CategorySidebarProps {
  categories: Category[];
  countsByCategory: Record<string, number>;
  totalProductCount: number;
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export function CategorySidebar({
  categories,
  countsByCategory,
  totalProductCount,
  selectedCategoryId,
  onSelectCategory,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}: CategorySidebarProps) {
  const handleSelect = (categoryId: string | null) => {
    onSelectCategory(categoryId);
    onCloseMobile();
  };

  const navContent = (collapsed: boolean) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div
          className={`mb-2 flex items-center ${
            collapsed ? "justify-center" : "justify-between px-2"
          }`}
        >
          {!collapsed && (
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Vegetable Aisles
            </span>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 lg:inline-flex"
            title={collapsed ? "Expand categories" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand categories" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="space-y-1" aria-label="Vegetable categories">
          {/* All Vegetables */}
          <button
            type="button"
            onClick={() => handleSelect(null)}
            title="All Fresh Vegetables"
            className={`group relative flex w-full items-center rounded-xl transition ${
              collapsed ? "justify-center p-2.5" : "justify-between px-3 py-2.5"
            } ${
              selectedCategoryId === null
                ? "bg-[#DCFCE7] font-semibold text-[#15803D]"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            {selectedCategoryId === null && !collapsed && (
              <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#16A34A]" />
            )}
            <span className="flex items-center gap-2.5 truncate">
              <LayoutGrid
                className={`h-4 w-4 shrink-0 ${
                  selectedCategoryId === null
                    ? "text-[#16A34A]"
                    : "text-slate-400 group-hover:text-slate-600"
                }`}
              />
              {!collapsed && (
                <span className="truncate text-sm">All Fresh Vegetables</span>
              )}
            </span>
            {!collapsed && (
              <span
                className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  selectedCategoryId === null
                    ? "bg-white text-[#15803D]"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {totalProductCount}
              </span>
            )}
          </button>

          {/* Individual Vegetable Categories */}
          {categories.map((cat) => {
            const isActive = selectedCategoryId === cat.id;
            const count = countsByCategory[cat.id] ?? 0;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelect(cat.id)}
                title={cat.name}
                className={`group relative flex w-full items-center rounded-xl transition ${
                  collapsed
                    ? "justify-center p-2.5"
                    : "justify-between px-3 py-2.5"
                } ${
                  isActive
                    ? "bg-[#DCFCE7] font-semibold text-[#15803D]"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {isActive && !collapsed && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#16A34A]" />
                )}
                <span className="flex min-w-0 items-center gap-2.5">
                  <CategoryIcon
                    name={cat.icon_name}
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? "text-[#16A34A]"
                        : "text-slate-400 group-hover:text-slate-600"
                    }`}
                  />
                  {!collapsed && (
                    <span className="truncate text-left text-sm">
                      {cat.name}
                    </span>
                  )}
                </span>
                {!collapsed && (
                  <span
                    className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      isActive
                        ? "bg-white text-[#15803D]"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Trust Note when expanded */}
      {!collapsed && (
        <div className="mt-6 space-y-2 rounded-2xl border border-emerald-100 bg-[#F8FAFC] p-3.5 text-xs text-slate-600">
          <div className="flex items-center gap-2 font-semibold text-[#15803D]">
            <Truck className="h-4 w-4 text-[#16A34A]" />
            <span>Free Dhaka Delivery ৳500+</span>
          </div>
          <p className="leading-relaxed text-slate-500">
            Orders under ৳500 have a flat ৳40 delivery charge.
          </p>
          <div className="flex items-center gap-2 pt-1 font-medium text-slate-700">
            <Banknote className="h-4 w-4 text-[#16A34A]" />
            <span>100% Cash on Delivery</span>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          isCollapsed ? "w-[74px]" : "w-64"
        }`}
      >
        <div className="sticky top-20 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs">
          {navContent(isCollapsed)}
        </div>
      </aside>

      {/* Mobile Slide-Over Category Drawer */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Vegetable Categories"
        >
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-base font-bold text-slate-900">
                Vegetable Categories
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close categories"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="scrollbar-thin flex-1 overflow-y-auto">
              {navContent(false)}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
