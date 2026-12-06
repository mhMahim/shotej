"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronDown, Minus, Plus, Scale, Sparkles, X } from "lucide-react";
import { getEffectivePrice, useCart } from "@/context/CartContext";
import { formatBDT } from "@/lib/format";
import {
  formatWeightAmount,
  getPackConfig,
  roundQty,
} from "@/lib/pack-options";
import type { Product } from "@/types/database";

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { addItem, updateQuantity, getItemQuantity, isHydrated } = useCart();

  const packConfig = getPackConfig(product.unit_label);
  const [selectedMultiplier, setSelectedMultiplier] = useState<number>(
    packConfig.defaultMultiplier
  );

  const qtyInBag = isHydrated ? getItemQuantity(product.id) : 0;
  const isOutOfStock = product.stock_quantity <= 0;
  const isLowStock = product.stock_quantity > 0 && product.stock_quantity < 10;

  const effectivePrice = getEffectivePrice(product);
  const hasDiscount = effectivePrice < product.price;
  const savings = hasDiscount ? product.price - effectivePrice : 0;

  const activeStep = selectedMultiplier;
  const bagDisplayLabel = formatWeightAmount(product.unit_label, qtyInBag);

  return (
    <article
      className={`group relative flex flex-col justify-between rounded-xl border bg-white px-3.5 pb-4 pt-3 transition-all duration-200 ${
        isOutOfStock
          ? "border-slate-200/80 opacity-85"
          : "border-slate-200/90 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
      }`}
    >
      {/* Top-left Discount Pill (when discounted) */}
      {hasDiscount && !isOutOfStock && (
        <span className="absolute left-2.5 top-2.5 z-10 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
          Save {formatBDT(savings)}
        </span>
      )}

      {/* Top-right Badge ("Fresh Today" or "Out of Stock") */}
      <div className="absolute right-2.5 top-2.5 z-10">
        {isOutOfStock ? (
          <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
            Out of Stock
          </span>
        ) : product.is_fresh_today ? (
          <span className="inline-flex items-center gap-1 rounded-md bg-[#16A34A] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
            Fresh Today
          </span>
        ) : null}
      </div>

      {/* Top Visual + Centered Info */}
      <div className="flex flex-col items-center">
        <div
          onClick={() => onQuickView?.(product)}
          className="relative mt-2 aspect-[4/3] w-full cursor-pointer overflow-hidden bg-white"
        >
          <Image
            src={product.image_url || "/images/vegetables/lal-alu.svg"}
            alt={product.name}
            fill
            unoptimized
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className={`object-contain p-1 transition-transform duration-300 ${
              isOutOfStock ? "grayscale-[40%]" : "group-hover:scale-105"
            }`}
          />
        </div>

        {/* Italic Delivery Tag */}
        <p className="mt-1 text-center text-[11px] italic text-slate-500">
          Delivery 1–2 hours
        </p>

        {/* Centered Title */}
        <h3
          onClick={() => onQuickView?.(product)}
          className="mt-1 line-clamp-2 min-h-[2.4rem] cursor-pointer text-center text-[13.5px] font-bold leading-snug text-slate-900 transition group-hover:text-[#15803D]"
        >
          {product.name}
        </h3>

        {/* Centered Price + Per Unit + Min/Tolerance */}
        <div className="mt-1.5 flex flex-wrap items-baseline justify-center gap-x-1.5 gap-y-0.5 text-center">
          <span className="text-lg font-extrabold text-[#16A34A]">
            {formatBDT(effectivePrice)}
          </span>
          {hasDiscount && (
            <span className="text-xs font-medium text-slate-400 line-through">
              {formatBDT(product.price)}
            </span>
          )}
          <span className="text-xs text-slate-500">
            {packConfig.perUnitLabel}
          </span>
          {(packConfig.minLabel || product.weight_tolerance) && (
            <span className="text-xs font-medium text-slate-800">
              ({packConfig.minLabel || product.weight_tolerance})
            </span>
          )}
        </div>

        {isLowStock && (
          <p className="mt-1 text-center text-[11px] font-semibold text-amber-700">
            Only {product.stock_quantity} left today
          </p>
        )}
      </div>

      {/* Bottom Weight Selector Dropdown + Morphing Pill CTA */}
      <div className="mt-3 flex flex-col items-center gap-2.5">
        {/* Centered Weight / Pack Selector */}
        <div className="relative inline-flex items-center">
          <select
            value={selectedMultiplier}
            disabled={isOutOfStock}
            onChange={(e) => setSelectedMultiplier(Number(e.target.value))}
            aria-label={`Select pack weight for ${product.name}`}
            className="h-8 min-w-[92px] cursor-pointer appearance-none rounded-md border border-slate-200 bg-white pl-3 pr-7 text-center text-xs font-medium text-slate-700 shadow-xs transition hover:border-emerald-300 focus:border-[#16A34A] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
          >
            {packConfig.options.map((opt) => (
              <option key={opt.label} value={opt.multiplier}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        {/* Pill Add to Bag / Morphing In-Bag Weight Stepper */}
        {isOutOfStock ? (
          <button
            type="button"
            disabled
            className="flex h-9 w-full cursor-not-allowed items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-400"
          >
            Out of Stock
          </button>
        ) : qtyInBag === 0 ? (
          <button
            type="button"
            onClick={() => addItem(product, activeStep)}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[#16A34A] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[#15803D] active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.75]" />
            <span>Add to Bag</span>
          </button>
        ) : (
          <div className="flex h-9 w-full items-center justify-between overflow-hidden rounded-full border border-[#16A34A] bg-[#DCFCE7] text-[#15803D] shadow-xs">
            <button
              type="button"
              onClick={() =>
                updateQuantity(product.id, roundQty(qtyInBag - activeStep))
              }
              className="flex h-full w-10 items-center justify-center border-r border-[#16A34A]/25 text-[#15803D] transition hover:bg-[#16A34A] hover:text-white"
              aria-label={`Decrease ${product.name} in bag`}
            >
              <Minus className="h-3.5 w-3.5 stroke-[2.75]" />
            </button>
            <span className="truncate px-1 text-center text-xs font-extrabold text-[#15803D]">
              {bagDisplayLabel} in Bag
            </span>
            <button
              type="button"
              onClick={() =>
                updateQuantity(product.id, roundQty(qtyInBag + activeStep))
              }
              disabled={qtyInBag >= product.stock_quantity}
              className="flex h-full w-10 items-center justify-center border-l border-[#16A34A]/25 text-[#15803D] transition hover:bg-[#16A34A] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={`Increase ${product.name} in bag`}
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.75]" />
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

  const packConfig = getPackConfig(product.unit_label);
  const step = packConfig.defaultMultiplier;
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

        <div className="relative aspect-[16/10] w-full bg-white">
          <Image
            src={product.image_url || "/images/vegetables/lal-alu.svg"}
            alt={product.name}
            fill
            unoptimized
            sizes="(max-width: 640px) 100vw, 512px"
            className="object-contain p-4"
          />
        </div>

        <div className="space-y-3 border-t border-slate-100 p-5 sm:p-6">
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
            <span className="text-2xl font-extrabold text-[#16A34A]">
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
              : `In stock: ${product.stock_quantity} (${product.unit_label} units) • Delivery in 1–2 hours • 100% Cash on Delivery`}
          </p>

          <div className="flex items-center gap-3 pt-2">
            {isOutOfStock ? (
              <button
                type="button"
                disabled
                className="flex-1 cursor-not-allowed rounded-full bg-slate-100 py-3 text-sm font-semibold text-slate-400"
              >
                Out of Stock
              </button>
            ) : qtyInBag === 0 ? (
              <button
                type="button"
                onClick={() => addItem(product, step)}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#16A34A] py-3 text-sm font-bold text-white transition hover:bg-[#15803D]"
              >
                <Plus className="h-4 w-4" />
                Add {product.unit_label} to Bag
              </button>
            ) : (
              <>
                <div className="flex h-11 items-center overflow-hidden rounded-full border border-[#16A34A] bg-[#DCFCE7]">
                  <button
                    type="button"
                    onClick={() =>
                      updateQuantity(product.id, roundQty(qtyInBag - step))
                    }
                    className="flex h-full w-11 items-center justify-center text-[#15803D] hover:bg-[#16A34A] hover:text-white"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="px-4 text-sm font-extrabold text-[#15803D]">
                    {formatWeightAmount(product.unit_label, qtyInBag)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateQuantity(product.id, roundQty(qtyInBag + step))
                    }
                    disabled={qtyInBag >= product.stock_quantity}
                    className="flex h-full w-11 items-center justify-center text-[#15803D] hover:bg-[#16A34A] hover:text-white disabled:opacity-45"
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
                  className="flex-1 rounded-full bg-[#16A34A] py-3 text-sm font-bold text-white transition hover:bg-[#15803D]"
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
