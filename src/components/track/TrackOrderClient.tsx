"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  PackageSearch,
  Phone,
  Search,
  Truck,
  XCircle,
} from "lucide-react";
import { Header } from "@/components/store/Header";
import {
  ORDER_STATUS_META,
  ORDER_TIMELINE_STEPS,
  normalizeBDPhone,
} from "@/lib/constants";
import { formatBDT, formatDateBD } from "@/lib/format";
import { formatWeightAmount } from "@/lib/pack-options";
import type { Order, Profile } from "@/types/database";

export function TrackOrderClient({
  initialOrderNumber,
  initialPhone,
  initialOrder = null,
  initialLookupError = null,
  userProfile,
  userEmail,
}: {
  initialOrderNumber?: string;
  initialPhone?: string;
  initialOrder?: Order | null;
  initialLookupError?: string | null;
  userProfile: Profile | null;
  userEmail: string | null;
}) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber ?? "");
  const [phone, setPhone] = useState(initialPhone ?? "");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialLookupError
  );
  const [order, setOrder] = useState<Order | null>(initialOrder);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOrd = orderNumber.trim().toUpperCase();
    const cleanPh = normalizeBDPhone(phone);

    if (!cleanOrd || !cleanPh) return;

    setLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch(
        `/api/orders/track?order_number=${encodeURIComponent(
          cleanOrd
        )}&phone=${encodeURIComponent(cleanPh)}`
      );
      const payload = await res.json();
      if (!res.ok) {
        setOrder(null);
        setErrorMessage(payload.error || "Unable to find matching order.");
        return;
      }
      setOrder(payload.order as Order);
    } catch {
      setErrorMessage("Network error while looking up your order.");
    } finally {
      setLoading(false);
    }
  };

  const currentStepIdx = order
    ? ORDER_TIMELINE_STEPS.indexOf(order.status)
    : -1;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Header
        showSearchAndCategories={false}
        userProfile={userProfile}
        userEmail={userEmail}
      />

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-[#16A34A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Vegetable Market
        </Link>

        {/* Lookup Form Card */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#16A34A]">
              <PackageSearch className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                Track Your Fresh Vegetable Order
              </h1>
              <p className="text-xs text-slate-500 sm:text-sm">
                Enter your Order Code (e.g.{" "}
                <span className="font-mono font-semibold">VEG-1001</span>) and
                BD phone number to see live delivery progress.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-5 grid gap-3 sm:grid-cols-12"
          >
            <div className="sm:col-span-5">
              <label
                htmlFor="trackOrderNumber"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                Order Number
              </label>
              <input
                id="trackOrderNumber"
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="VEG-1001"
                className="h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 font-mono text-sm uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 focus:border-[#16A34A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="trackPhone"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                BD Phone Number
              </label>
              <input
                id="trackPhone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01712345678"
                className="h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#16A34A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>

            <div className="flex items-end sm:col-span-3">
              <button
                type="submit"
                disabled={loading}
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-4 text-sm font-bold text-white transition hover:bg-[#15803D] disabled:opacity-60"
              >
                <Search className="h-4 w-4" />
                {loading ? "Checking..." : "Track"}
              </button>
            </div>
          </form>

          {errorMessage && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {errorMessage}
            </div>
          )}
        </section>

        {/* Live Status Result */}
        {order && (
          <section className="mt-6 space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-lg font-extrabold text-slate-900">
                    {order.order_number}
                  </span>
                  <span
                    className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                      ORDER_STATUS_META[order.status].badgeClass
                    }`}
                  >
                    {ORDER_STATUS_META[order.status].label}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Placed on {formatDateBD(order.created_at)}
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Cash on Delivery Total
                </p>
                <p className="text-xl font-extrabold text-[#15803D]">
                  {formatBDT(order.total_amount)}
                </p>
              </div>
            </div>

            {order.status === "cancelled" ? (
              <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <XCircle className="h-6 w-6 shrink-0 text-rose-600" />
                <div>
                  <p className="font-bold">Order Cancelled</p>
                  <p className="text-xs text-rose-700">
                    This order was cancelled. Place a new order anytime from the
                    storefront.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-600">
                  {ORDER_STATUS_META[order.status].description}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                  {ORDER_TIMELINE_STEPS.map((step, index) => {
                    const reached = currentStepIdx >= index;
                    const isCurrent = currentStepIdx === index;
                    const meta = ORDER_STATUS_META[step];

                    return (
                      <div
                        key={step}
                        className={`flex items-center gap-2.5 rounded-xl border p-3 transition sm:flex-col sm:items-start sm:gap-1.5 ${
                          reached
                            ? "border-emerald-300 bg-[#DCFCE7]/60 text-[#15803D]"
                            : "border-slate-200 bg-[#F8FAFC] text-slate-400"
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          {step === "out_for_delivery" ? (
                            <Truck className="h-4 w-4 shrink-0" />
                          ) : step === "packing" ? (
                            <Package className="h-4 w-4 shrink-0" />
                          ) : (
                            <CheckCircle2
                              className={`h-4 w-4 shrink-0 ${
                                isCurrent ? "animate-pulse" : ""
                              }`}
                            />
                          )}
                          <span className="text-[11px] font-extrabold uppercase tracking-wide">
                            Step {index + 1}
                          </span>
                        </div>
                        <span className="text-xs font-bold">
                          {meta.shortLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid gap-3 rounded-2xl border border-slate-100 bg-[#F8FAFC] p-4 text-xs sm:grid-cols-3">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                <div>
                  <p className="font-semibold text-slate-500">Address</p>
                  <p className="font-bold text-slate-900">
                    {order.delivery_area}, Dhaka
                  </p>
                  <p className="text-slate-600">{order.delivery_address}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                <div>
                  <p className="font-semibold text-slate-500">Delivery Slot</p>
                  <p className="font-bold text-slate-900">
                    {order.delivery_slot}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                <div>
                  <p className="font-semibold text-slate-500">Recipient</p>
                  <p className="font-bold text-slate-900">
                    {order.customer_name}
                  </p>
                  <p className="text-slate-600">{order.customer_phone}</p>
                </div>
              </div>
            </div>

            <div>
              <h2 className="mb-2.5 text-sm font-extrabold text-slate-900">
                Packed Vegetables
              </h2>
              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#F8FAFC] text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Vegetable</th>
                      <th className="px-4 py-2.5">Pack Weight</th>
                      <th className="px-4 py-2.5 text-right">Qty</th>
                      <th className="px-4 py-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(order.order_items ?? []).map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-2.5 font-semibold text-slate-900">
                          {item.product_name}
                        </td>
                        <td className="px-4 py-2.5 text-slate-500">
                          {item.unit_label}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-700">
                          {formatWeightAmount(item.unit_label, Number(item.quantity))}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-slate-900">
                          {formatBDT(item.total_price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#15803D]">
                  <Banknote className="h-4 w-4 text-[#16A34A]" />
                  Payment Method: Cash on Delivery (COD)
                </span>
                <div className="flex items-center gap-4">
                  <span>Subtotal: {formatBDT(order.subtotal)}</span>
                  <span>
                    Delivery:{" "}
                    {Number(order.delivery_fee) === 0
                      ? "FREE"
                      : formatBDT(order.delivery_fee)}
                  </span>
                  <strong className="text-sm text-slate-900">
                    Total: {formatBDT(order.total_amount)}
                  </strong>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
