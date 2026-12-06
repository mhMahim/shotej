"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/constants";
import { formatBDT } from "@/lib/format";
import {
  formatWeightAmount,
  getPackConfig,
  roundQty,
} from "@/lib/pack-options";

export function ShoppingBagDrawer() {
  const {
    items,
    isBagOpen,
    closeBag,
    itemCount,
    subtotal,
    deliveryFee,
    totalAmount,
    amountForFreeDelivery,
    freeDeliveryProgress,
    updateQuantity,
    removeItem,
    deliveryArea,
  } = useCart();

  if (!isBagOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px] transition-opacity"
        onClick={closeBag}
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Fresh Shopping Bag
              </h2>
              <p className="text-xs text-slate-500">
                {itemCount} {itemCount === 1 ? "item" : "items"} • Delivering to{" "}
                <span className="font-medium text-[#15803D]">{deliveryArea}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeBag}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close shopping bag"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Delivery Progress Bar */}
        <div className="border-b border-emerald-100 bg-[#F8FAFC] px-4 py-3 sm:px-5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
            {subtotal === 0 ? (
              <span className="flex items-center gap-1.5 text-slate-600">
                <Truck className="h-4 w-4 text-[#16A34A]" />
                Free Dhaka delivery on orders above{" "}
                <strong className="text-slate-900">
                  {formatBDT(FREE_DELIVERY_THRESHOLD)}
                </strong>
              </span>
            ) : amountForFreeDelivery > 0 ? (
              <span className="flex items-center gap-1.5 text-slate-700">
                <Truck className="h-4 w-4 text-[#16A34A]" />
                Add{" "}
                <strong className="text-[#15803D]">
                  {formatBDT(amountForFreeDelivery)}
                </strong>{" "}
                more for Free Delivery
              </span>
            ) : (
              <span className="flex items-center gap-1.5 font-semibold text-[#15803D]">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                Free Delivery unlocked! Save ৳40
              </span>
            )}
            <span className="text-[11px] font-semibold text-[#15803D]">
              {freeDeliveryProgress}%
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-[#DCFCE7]">
            <div
              className="h-full rounded-full bg-[#16A34A] transition-all duration-300"
              style={{ width: `${freeDeliveryProgress}%` }}
            />
          </div>
        </div>

        {/* Bag Items */}
        <div className="scrollbar-thin flex-1 overflow-y-auto px-4 py-3 sm:px-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#16A34A]">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                Your fresh bag is empty
              </h3>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                Add morning-harvested vegetables like Deshi Peyaj, Lal Alu, or
                Lal Shak to get started.
              </p>
              <button
                type="button"
                onClick={closeBag}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#15803D]"
              >
                Browse Vegetables
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map((item) => {
                const lineTotal = item.effectivePrice * item.quantity;
                const hasDiscount =
                  item.discountPrice !== null &&
                  item.discountPrice < item.price;
                const packStep =
                  getPackConfig(item.unitLabel).options[0]?.multiplier ?? 1;
                const weightText = formatWeightAmount(
                  item.unitLabel,
                  item.quantity
                );

                return (
                  <li key={item.productId} className="flex gap-3 py-3.5">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-white">
                      <Image
                        src={item.imageUrl || "/images/vegetables/lal-alu.svg"}
                        alt={item.name}
                        fill
                        unoptimized
                        sizes="64px"
                        className="object-contain p-1"
                      />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-semibold text-slate-900">
                            {item.name}
                          </h4>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {formatBDT(item.effectivePrice)} / {item.unitLabel}
                            {item.weightTolerance
                              ? ` (${item.weightTolerance})`
                              : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId)}
                          className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        {/* Stepper */}
                        <div className="inline-flex items-center rounded-full border border-[#16A34A]/40 bg-[#DCFCE7]/50">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                roundQty(item.quantity - packStep)
                              )
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-l-full text-[#15803D] transition hover:bg-[#16A34A] hover:text-white"
                            aria-label={`Decrease ${item.name} quantity`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[3.75rem] px-1.5 text-center text-xs font-extrabold text-[#15803D]">
                            {weightText}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                roundQty(item.quantity + packStep)
                              )
                            }
                            disabled={
                              item.stockQuantity > 0 &&
                              item.quantity >= item.stockQuantity
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-r-full text-[#15803D] transition hover:bg-[#16A34A] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label={`Increase ${item.name} quantity`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Line Price */}
                        <div className="text-right">
                          <p className="text-sm font-bold text-slate-900">
                            {formatBDT(lineTotal)}
                          </p>
                          {hasDiscount && (
                            <p className="text-[11px] text-slate-400 line-through">
                              {formatBDT(item.price * item.quantity)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer Totals & COD Checkout CTA */}
        {items.length > 0 && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 sm:px-5">
            <div className="mb-3 space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-medium text-slate-900">
                  {formatBDT(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Dhaka Delivery Fee</span>
                {deliveryFee === 0 ? (
                  <span className="font-semibold text-[#16A34A]">FREE</span>
                ) : (
                  <span className="font-medium text-slate-900">
                    {formatBDT(deliveryFee)}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-base font-bold text-slate-900">
                <span>Total (Cash on Delivery)</span>
                <span className="text-[#15803D]">{formatBDT(totalAmount)}</span>
              </div>
            </div>

            <div className="mb-3 flex items-center gap-2 rounded-lg bg-[#DCFCE7]/60 px-3 py-1.5 text-xs font-medium text-[#15803D]">
              <Banknote className="h-4 w-4 shrink-0" />
              <span>100% Cash on Delivery — Inspect freshness before paying</span>
            </div>

            <Link
              href="/checkout"
              onClick={closeBag}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#15803D]"
            >
              <span>Proceed to COD Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
