"use client";

import Image from "next/image";
import { Minus, Plus, Scale, ShoppingBag, Sparkles, X } from "lucide-react";
import { getEffectivePrice, useCart } from "@/context/CartContext";
import { formatBDT } from "@/lib/format";
import type { Product } from "@/types/database";

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { addItem, updateQuantity, getItemQuantity, isHydrated } = useCart();

  const qtyInBag = isHydrated ? getItemQuantity(product.id) : 0;
  const isOutOfStock = product.stock_quantity <= 0;
  const isLowStock = product.stock_quantity > 0 && product.stock_quantity < 10;

  const effectivePrice = getEffectivePrice(product);
  const hasDiscount = effectivePrice < product.price;
  const savings = hasDiscount ? product.price - effectivePrice : 0;

  return (
    <article
      className={`group flex flex-col justify-between overflow-hidden rounded-2xl border bg-white transition-all duration-200 ${
        isOutOfStock
          ? "border-slate-200/80 opacity-85"
          : "border-slate-200/90 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
      }`}
    >
      {/* Top Visual & Badges */}
      <div>
        <div
          onClick={() => onQuickView?.(product)}
          className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-slate-50"
        >
          <Image
            src={product.image_url || "/images/vegetables/lal-alu.svg"}
            alt={product.name}
            fill
            unoptimized
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className={`object-cover transition-transform duration-300 ${
              isOutOfStock ? "grayscale-[35%]" : "group-hover:scale-105"
            }`}
          />

          {/* Top-left Badges */}
          <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
            {product.is_fresh_today && !isOutOfStock && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7]/95 px-2 py-0.5 text-[10px] font-bold text-[#15803D] shadow-xs backdrop-blur-xs">
                <Sparkles className="h-3 w-3 text-[#16A34A]" />
                Fresh Today
              </span>
            )}
            {hasDiscount && !isOutOfStock && (
              <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                Save {formatBDT(savings)}
              </span>
            )}
          </div>

          {/* Out of Stock Overlay */}
          {isOutOfStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900/35 backdrop-blur-[1px]">
              <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-rose-700 shadow-sm">
                Out of Stock
              </span>
            </div>
          )}
        </div>

        {/* Details */}
        <div className="p-3 pb-2">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
              <Scale className="h-3 w-3 text-[#16A34A]" />
              {product.unit_label}
            </span>
            {product.weight_tolerance && (
              <span className="text-[11px] font-medium text-slate-400">
                {product.weight_tolerance}
              </span>
            )}
          </div>

          <h3
            onClick={() => onQuickView?.(product)}
            className="line-clamp-2 min-h-[2.5rem] cursor-pointer text-sm font-bold leading-snug text-slate-900 transition group-hover:text-[#15803D]"
          >
            {product.name}
          </h3>

          {isLowStock && (
            <p className="mt-1 text-[11px] font-semibold text-amber-700">
              Only {product.stock_quantity} left today
            </p>
          )}
        </div>
      </div>

      {/* Price & Add to Bag / Morphing Quantity Stepper */}
      <div className="px-3 pb-3 pt-1">
        <div className="mb-2.5 flex items-baseline gap-2">
          <span className="text-base font-extrabold text-slate-900 sm:text-lg">
            {formatBDT(effectivePrice)}
          </span>
          {hasDiscount && (
            <span className="text-xs font-medium text-slate-400 line-through">
              {formatBDT(product.price)}
            </span>
          )}
        </div>

        {isOutOfStock ? (
          <button
            type="button"
            disabled
            className="flex h-9 w-full cursor-not-allowed items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-400"
          >
            Out of Stock
          </button>
        ) : qtyInBag === 0 ? (
          <button
            type="button"
            onClick={() => addItem(product, 1)}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3 text-xs font-bold text-white shadow-xs transition hover:bg-[#15803D] active:scale-[0.98]"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Add to Bag</span>
          </button>
        ) : (
          <div className="flex h-9 w-full items-center justify-between overflow-hidden rounded-xl border border-[#16A34A] bg-[#DCFCE7]/50">
            <button
              type="button"
              onClick={() => updateQuantity(product.id, qtyInBag - 1)}
              className="flex h-full w-10 items-center justify-center bg-[#16A34A] text-white transition hover:bg-[#15803D]"
              aria-label={`Remove one ${product.name}`}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="text-xs font-extrabold text-[#15803D]">
              {qtyInBag} in bag
            </span>
            <button
              type="button"
              onClick={() => updateQuantity(product.id, qtyInBag + 1)}
              disabled={qtyInBag >= product.stock_quantity}
              className="flex h-full w-10 items-center justify-center bg-[#16A34A] text-white transition hover:bg-[#15803D] disabled:cursor-not-allowed disabled:opacity-45"
              aria-label={`Add one more ${product.name}`}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export function ProductQuickViewModal({
  product,
  categoryName,
  onClose,
}: {
  product: Product | null;
  categoryName?: string;
  onClose: () => void;
}) {
  const { addItem, updateQuantity, getItemQuantity, openBag } = useCart();

  if (!product) return null;

  const qtyInBag = getItemQuantity(product.id);
  const isOutOfStock = product.stock_quantity <= 0;
  const effectivePrice = getEffectivePrice(product);
  const hasDiscount = effectivePrice < product.price;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3.5 top-3.5 z-10 rounded-full bg-white/90 p-2 text-slate-600 shadow-sm transition hover:bg-slate-100"
          aria-label="Close quick view"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative aspect-[16/10] w-full bg-slate-50">
          <Image
            src={product.image_url || "/images/vegetables/lal-alu.svg"}
            alt={product.name}
            fill
            unoptimized
            sizes="(max-width: 640px) 100vw, 512px"
            className="object-cover"
          />
        </div>

        <div className="space-y-3 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            {categoryName && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                {categoryName}
              </span>
            )}
            {product.is_fresh_today && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-bold text-[#15803D]">
                <Sparkles className="h-3 w-3" />
                Fresh Today
              </span>
            )}
          </div>

          <h2 className="text-xl font-extrabold text-slate-900">
            {product.name}
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-2xl font-extrabold text-[#15803D]">
              {formatBDT(effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="text-sm text-slate-400 line-through">
                {formatBDT(product.price)}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
              <Scale className="h-3.5 w-3.5 text-[#16A34A]" />
              {product.unit_label}
              {product.weight_tolerance ? ` (${product.weight_tolerance})` : ""}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-slate-600">
            {product.description ||
              "Morning-harvested fresh produce carefully inspected before dispatch."}
          </p>

          <p className="text-xs font-medium text-slate-500">
            {isOutOfStock
              ? "Currently out of stock for today's slot."
              : `In stock: ${product.stock_quantity} units available • 100% Cash on Delivery`}
          </p>

          <div className="flex items-center gap-3 pt-2">
            {isOutOfStock ? (
              <button
                type="button"
                disabled
                className="flex-1 cursor-not-allowed rounded-xl bg-slate-100 py-3 text-sm font-semibold text-slate-400"
              >
                Out of Stock
              </button>
            ) : qtyInBag === 0 ? (
              <button
                type="button"
                onClick={() => addItem(product, 1)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#16A34A] py-3 text-sm font-bold text-white transition hover:bg-[#15803D]"
              >
                <ShoppingBag className="h-4 w-4" />
                Add to Bag
              </button>
            ) : (
              <>
                <div className="flex h-11 items-center overflow-hidden rounded-xl border border-[#16A34A] bg-[#DCFCE7]/40">
                  <button
                    type="button"
                    onClick={() => updateQuantity(product.id, qtyInBag - 1)}
                    className="flex h-full w-11 items-center justify-center bg-[#16A34A] text-white hover:bg-[#15803D]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="px-4 text-sm font-extrabold text-[#15803D]">
                    {qtyInBag}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(product.id, qtyInBag + 1)}
                    disabled={qtyInBag >= product.stock_quantity}
                    className="flex h-full w-11 items-center justify-center bg-[#16A34A] text-white hover:bg-[#15803D] disabled:opacity-45"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openBag();
                  }}
                  className="flex-1 rounded-xl bg-[#15803D] py-3 text-sm font-bold text-white transition hover:bg-emerald-900"
                >
                  View Bag
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
