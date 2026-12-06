"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CalendarClock,
  CheckCircle2,
  Clock,
  Package,
} from "lucide-react";
import { ORDER_STATUS_META } from "@/lib/constants";
import { formatBDT, formatDateBD, getDhakaDateKey } from "@/lib/format";
import type { Order, OrderStatus, Product } from "@/types/database";

const STATUS_OPTIONS: OrderStatus[] = [
  "pending",
  "confirmed",
  "packing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export function AdminDashboardClient({
  initialOrders,
  lowStockProducts,
}: {
  initialOrders: Order[];
  lowStockProducts: Product[];
}) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const todayKey = getDhakaDateKey(new Date());

  const totalRevenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total_amount ?? 0), 0);

  const todaysOrders = orders.filter(
    (o) => getDhakaDateKey(o.created_at) === todayKey
  ).length;

  const pendingOrdersCount = orders.filter(
    (o) => o.status === "pending"
  ).length;

  const recentOrders = orders.slice(0, 10);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    setToast(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setToast(payload.error || "Could not update status.");
        return;
      }

      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? (payload.order as Order) : o))
      );

      setToast(
        payload.stockUpdated
          ? `Order ${payload.order.order_number} updated to ${ORDER_STATUS_META[nextStatus].shortLabel} (vegetable stock synced).`
          : `Order ${payload.order.order_number} updated to ${ORDER_STATUS_META[nextStatus].shortLabel}.`
      );
    } catch {
      setToast("Network error updating order status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Store Overview
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Real-time COD revenue, Dhaka orders, and daily vegetable inventory
            alerts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/products"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-emerald-300 hover:text-[#15803D]"
          >
            Update Market Prices
          </Link>
          <Link
            href="/admin/orders"
            className="rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#15803D]"
          >
            Manage COD Orders
          </Link>
        </div>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-[#DCFCE7] px-4 py-2.5 text-xs font-bold text-[#15803D]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Revenue
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#16A34A]">
              <Banknote className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">
            {formatBDT(totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Active &amp; delivered COD orders
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Today&apos;s Orders
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <CalendarClock className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">
            {todaysOrders}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Placed today (Dhaka time)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Pending COD Orders
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">
            {pendingOrdersCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Awaiting confirmation &amp; stock lock
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Low-Stock (&lt; 10)
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">
            {lowStockProducts.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Vegetables needing restock
          </p>
        </div>
      </div>

      {/* Recent Orders + Low-Stock Sidebar */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Recent COD Orders with 1-click Status Updates */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">
              Recent COD Orders
            </h2>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#16A34A] hover:underline"
            >
              View all orders
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
              No COD orders placed yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-2.5 pr-3">Order</th>
                    <th className="px-3 py-2.5">Customer &amp; Area</th>
                    <th className="px-3 py-2.5">Total</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="py-2.5 pl-3 text-right">1-Click Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 pr-3 align-top">
                        <p className="font-mono font-extrabold text-slate-900">
                          {order.order_number}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {formatDateBD(order.created_at)}
                        </p>
                      </td>
                      <td className="px-3 py-3 align-top">
                        <p className="font-bold text-slate-900">
                          {order.customer_name}
                        </p>
                        <p className="text-slate-500">
                          {order.delivery_area} • {order.customer_phone}
                        </p>
                      </td>
                      <td className="px-3 py-3 align-top font-extrabold text-[#15803D]">
                        {formatBDT(order.total_amount)}
                      </td>
                      <td className="px-3 py-3 align-top">
                        <select
                          value={order.status}
                          disabled={updatingId === order.id}
                          onChange={(e) =>
                            handleStatusChange(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className={`rounded-lg border px-2 py-1 text-[11px] font-bold focus:outline-none ${
                            ORDER_STATUS_META[order.status].badgeClass
                          }`}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_META[st].shortLabel}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 pl-3 text-right align-top">
                        {order.status === "pending" ? (
                          <button
                            type="button"
                            disabled={updatingId === order.id}
                            onClick={() =>
                              handleStatusChange(order.id, "confirmed")
                            }
                            className="rounded-lg bg-[#16A34A] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#15803D] disabled:opacity-50"
                          >
                            Confirm COD
                          </button>
                        ) : order.status === "confirmed" ? (
                          <button
                            type="button"
                            disabled={updatingId === order.id}
                            onClick={() =>
                              handleStatusChange(order.id, "packing")
                            }
                            className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                          >
                            Start Packing
                          </button>
                        ) : order.status === "packing" ? (
                          <button
                            type="button"
                            disabled={updatingId === order.id}
                            onClick={() =>
                              handleStatusChange(order.id, "out_for_delivery")
                            }
                            className="rounded-lg bg-sky-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-sky-700 disabled:opacity-50"
                          >
                            Dispatch Rider
                          </button>
                        ) : order.status === "out_for_delivery" ? (
                          <button
                            type="button"
                            disabled={updatingId === order.id}
                            onClick={() =>
                              handleStatusChange(order.id, "delivered")
                            }
                            className="rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                          >
                            Mark Delivered
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            Completed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low Stock Alert Panel */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Package className="h-4 w-4 text-rose-600" />
              Low-Stock Vegetables
            </h2>
            <Link
              href="/admin/products?filter=low_stock"
              className="text-xs font-bold text-[#16A34A] hover:underline"
            >
              Restock all
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="rounded-xl bg-[#DCFCE7]/50 p-4 text-xs font-semibold text-[#15803D]">
              All vegetables have 10+ units in stock today!
            </div>
          ) : (
            <ul className="space-y-2.5">
              {lowStockProducts.map((prod) => (
                <li
                  key={prod.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {prod.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {prod.unit_label} • {formatBDT(prod.discount_price ?? prod.price)}
                    </p>
                  </div>
                  <span
                    className={`ml-2 shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      prod.stock_quantity === 0
                        ? "bg-rose-100 text-rose-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {prod.stock_quantity === 0
                      ? "Out of stock"
                      : `${prod.stock_quantity} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
