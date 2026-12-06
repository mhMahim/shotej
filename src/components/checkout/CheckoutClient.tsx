"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  PackageSearch,
  Phone,
  ShoppingBag,
  ShieldCheck,
  Truck,
  User,
} from "lucide-react";
import { Header } from "@/components/store/Header";
import { useCart } from "@/context/CartContext";
import {
  DELIVERY_SLOTS,
  DHAKA_DELIVERY_AREAS,
  isValidBDPhone,
  normalizeBDPhone,
} from "@/lib/constants";
import { formatBDT } from "@/lib/format";
import { formatWeightAmount } from "@/lib/pack-options";
import type { Profile } from "@/types/database";

interface ConfirmedOrder {
  id: string;
  order_number: string;
  subtotal: number;
  delivery_fee: number;
  total_amount: number;
  status: string;
  created_at: string;
  customer_phone: string;
  customer_name: string;
  delivery_area: string;
  delivery_slot: string;
  delivery_address: string;
}

export function CheckoutClient({
  userProfile,
  userEmail,
}: {
  userProfile: Profile | null;
  userEmail: string | null;
}) {
  const {
    items,
    deliveryArea: bagDeliveryArea,
    setDeliveryArea: setBagDeliveryArea,
    subtotal,
    deliveryFee,
    totalAmount,
    clearCart,
    isHydrated,
  } = useCart();

  const [customerName, setCustomerName] = useState(
    userProfile?.full_name ?? ""
  );
  const [customerPhone, setCustomerPhone] = useState(userProfile?.phone ?? "");
  const [deliveryArea, setDeliveryArea] = useState(
    userProfile?.delivery_area || bagDeliveryArea || DHAKA_DELIVERY_AREAS[0]
  );
  const [deliveryAddress, setDeliveryAddress] = useState(
    userProfile?.address ?? ""
  );
  const [deliverySlot, setDeliverySlot] = useState<string>(DELIVERY_SLOTS[0]);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(
    null
  );
  const [copiedCode, setCopiedCode] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanPhone = normalizeBDPhone(customerPhone);
    if (customerName.trim().length < 2) {
      setErrorMessage("Please enter your full name.");
      return;
    }
    if (!isValidBDPhone(cleanPhone)) {
      setErrorMessage(
        "Please enter a valid Bangladesh mobile number starting with 01 (e.g. 01712345678)."
      );
      return;
    }
    if (deliveryAddress.trim().length < 5) {
      setErrorMessage(
        "Please enter your full house/road/flat address in Dhaka."
      );
      return;
    }
    if (items.length === 0) {
      setErrorMessage("Your shopping bag is empty.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: cleanPhone,
          deliveryAddress: deliveryAddress.trim(),
          deliveryArea,
          deliverySlot,
          notes: notes.trim(),
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setErrorMessage(payload.error || "Failed to confirm your COD order.");
        return;
      }

      setConfirmedOrder({
        ...payload.order,
        customer_phone: cleanPhone,
        customer_name: customerName.trim(),
        delivery_area: deliveryArea,
        delivery_slot: deliverySlot,
        delivery_address: deliveryAddress.trim(),
      });
      clearCart();
    } catch {
      setErrorMessage(
        "Network error while submitting your order. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyOrderNumber = async () => {
    if (!confirmedOrder) return;
    try {
      await navigator.clipboard.writeText(confirmedOrder.order_number);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Header
        showSearchAndCategories={false}
        userProfile={userProfile}
        userEmail={userEmail}
      />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-[#16A34A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Vegetable Market
        </Link>

        {/* Order Confirmation Screen */}
        {confirmedOrder ? (
          <div className="mx-auto max-w-2xl rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col items-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#DCFCE7] text-[#16A34A]">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <span className="rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#15803D]">
                Cash on Delivery Confirmed
              </span>
              <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
                Thank you, {confirmedOrder.customer_name}!
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Your fresh vegetable order has been received. Keep{" "}
                <strong className="text-slate-900">
                  {formatBDT(confirmedOrder.total_amount)}
                </strong>{" "}
                ready in cash upon delivery.
              </p>

              {/* Order Number Highlight Card */}
              <div className="mt-6 flex w-full max-w-sm items-center justify-between rounded-2xl border border-emerald-200 bg-[#F8FAFC] px-4 py-3.5">
                <div className="text-left">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Order Reference Code
                  </p>
                  <p className="font-mono text-xl font-extrabold text-[#15803D]">
                    {confirmedOrder.order_number}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyOrderNumber}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-[#15803D]"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-3 rounded-2xl border border-slate-100 bg-[#F8FAFC] p-4 text-xs text-slate-600 sm:grid-cols-2">
              <div>
                <p className="font-semibold text-slate-400">Delivery Area</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {confirmedOrder.delivery_area}, Dhaka
                </p>
                <p className="mt-1 text-slate-500">
                  {confirmedOrder.delivery_address}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-400">
                  Preferred Delivery Slot
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {confirmedOrder.delivery_slot}
                </p>
                <p className="mt-1 text-slate-500">
                  Phone: {confirmedOrder.customer_phone}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                href={`/track-order?order=${encodeURIComponent(
                  confirmedOrder.order_number
                )}&phone=${encodeURIComponent(confirmedOrder.customer_phone)}`}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#15803D]"
              >
                <PackageSearch className="h-4 w-4" />
                Track Live Delivery Status
              </Link>
              <Link
                href="/"
                className="flex flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        ) : !isHydrated ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading your fresh bag...
          </div>
        ) : items.length === 0 ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#16A34A]">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Your bag is currently empty
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Add fresh Bangladeshi vegetables to your bag before checking out.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#16A34A] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#15803D]"
            >
              Shop Fresh Vegetables
            </Link>
          </div>
        ) : (
          /* Single-Page COD-Only Checkout Form */
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: Delivery Details Form */}
            <form
              onSubmit={handleSubmit}
              className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7 lg:col-span-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h1 className="text-xl font-extrabold text-slate-900">
                    Fast Cash on Delivery Checkout
                  </h1>
                  <p className="text-xs text-slate-500">
                    No account or card required — pay in Taka (৳) at your door.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1.5 text-xs font-bold text-[#15803D]">
                  <Banknote className="h-4 w-4 text-[#16A34A]" />
                  100% COD Only
                </span>
              </div>

              {/* COD Badge Banner */}
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-[#DCFCE7]/50 p-3.5 text-xs text-[#15803D]">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
                <div>
                  <p className="font-bold">
                    Cash on Delivery (Pay when you receive fresh vegetables)
                  </p>
                  <p className="mt-0.5 text-[#15803D]/90">
                    Check your produce freshness and weights at delivery before
                    paying our rider.
                  </p>
                </div>
              </div>

              {errorMessage && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                  {errorMessage}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="customerName"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700"
                  >
                    <User className="h-3.5 w-3.5 text-[#16A34A]" />
                    Full Name *
                  </label>
                  <input
                    id="customerName"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Nusrat Jahan"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#16A34A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="customerPhone"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#16A34A]" />
                    BD Mobile Number *
                  </label>
                  <input
                    id="customerPhone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="01712345678"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#16A34A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    11-digit BD format (013–019XXXXXXXX)
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="deliveryArea"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
                    Dhaka Delivery Area *
                  </label>
                  <select
                    id="deliveryArea"
                    value={deliveryArea}
                    onChange={(e) => {
                      setDeliveryArea(e.target.value);
                      setBagDeliveryArea(e.target.value);
                    }}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm font-medium text-slate-900 focus:border-[#16A34A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                  >
                    {DHAKA_DELIVERY_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="deliverySlot"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700"
                  >
                    <Clock className="h-3.5 w-3.5 text-[#16A34A]" />
                    Preferred Delivery Slot *
                  </label>
                  <select
                    id="deliverySlot"
                    value={deliverySlot}
                    onChange={(e) => setDeliverySlot(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm font-medium text-slate-900 focus:border-[#16A34A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                  >
                    {DELIVERY_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="deliveryAddress"
                  className="mb-1.5 block text-xs font-bold text-slate-700"
                >
                  Full House / Road / Flat Address *
                </label>
                <textarea
                  id="deliveryAddress"
                  required
                  rows={2}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House 24, Road 9/A, Flat 4B (Near Mosque)"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#16A34A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                />
              </div>

              <div>
                <label
                  htmlFor="notes"
                  className="mb-1.5 block text-xs font-bold text-slate-700"
                >
                  Delivery Instructions (Optional)
                </label>
                <input
                  id="notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Call upon arrival at gate, choose firmer tomatoes"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#16A34A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-6 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#15803D] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Truck className="h-4 w-4" />
                {submitting
                  ? "Confirming Your Fresh Order..."
                  : `Confirm COD Order (${formatBDT(totalAmount)})`}
              </button>
            </form>

            {/* Right: Order Bag Summary */}
            <aside className="lg:col-span-5">
              <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
                <h2 className="border-b border-slate-100 pb-3 text-base font-extrabold text-slate-900">
                  Order Summary ({items.length}{" "}
                  {items.length === 1 ? "type" : "types"})
                </h2>

                <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto py-1">
                  {items.map((item) => (
                    <li
                      key={item.productId}
                      className="flex items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Image
                          src={
                            item.imageUrl || "/images/vegetables/lal-alu.svg"
                          }
                          alt={item.name}
                          width={44}
                          height={44}
                          unoptimized
                          className="h-11 w-11 shrink-0 rounded-lg border border-slate-100 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatWeightAmount(item.unitLabel, item.quantity)} (
                            {formatBDT(item.effectivePrice)} / {item.unitLabel})
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-bold text-slate-900">
                        {formatBDT(item.effectivePrice * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-semibold text-slate-900">
                      {formatBDT(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Dhaka Delivery ({deliveryArea})</span>
                    {deliveryFee === 0 ? (
                      <span className="font-bold text-[#16A34A]">FREE</span>
                    ) : (
                      <span className="font-semibold text-slate-900">
                        {formatBDT(deliveryFee)}
                      </span>
                    )}
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-extrabold text-slate-900">
                    <span>Payable Cash on Delivery</span>
                    <span className="text-[#15803D]">
                      {formatBDT(totalAmount)}
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
