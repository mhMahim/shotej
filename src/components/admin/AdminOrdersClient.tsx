"use client";

import { useMemo, useState } from "react";
import {
  Banknote,
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
  PackageCheck,
  Phone,
  Search,
  X,
} from "lucide-react";
import { ORDER_STATUS_META } from "@/lib/constants";
import { formatBDT, formatDateBD } from "@/lib/format";
import { formatWeightAmount } from "@/lib/pack-options";
import type { Order, OrderStatus } from "@/types/database";

const ALL_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "packing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export function AdminOrdersClient({
  initialOrders,
}: {
  initialOrders: Order[];
}) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const countsByStatus = useMemo(() => {
    const map: Record<string, number> = { all: orders.length };
    for (const s of ALL_STATUSES) map[s] = 0;
    for (const o of orders) {
      map[o.status] = (map[o.status] ?? 0) + 1;
    }
    return map;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q) ||
        o.delivery_area.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, search]);

  const handleStatusUpdate = async (orderId: string, nextStatus: OrderStatus) => {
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
        setToast({
          type: "error",
          text: payload.error || "Failed to update order status.",
        });
        return;
      }

      const updated = payload.order as Order;
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? updated : o))
      );
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(updated);
      }

      setToast({
        type: "success",
        text: payload.stockUpdated
          ? `${updated.order_number} marked ${ORDER_STATUS_META[nextStatus].shortLabel} — product stock_quantity automatically updated.`
          : `${updated.order_number} marked ${ORDER_STATUS_META[nextStatus].shortLabel}.`,
      });
    } catch {
      setToast({
        type: "error",
        text: "Network error while updating order status.",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          COD Order &amp; Packing Queue
        </h1>
        <p className="text-xs text-slate-500 sm:text-sm">
          Confirm Cash-on-Delivery orders (automatically deducts vegetable
          stock), open itemized packing weights, and track Dhaka dispatches.
        </p>
      </div>

      {toast && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold ${
            toast.type === "success"
              ? "border-emerald-200 bg-[#DCFCE7] text-[#15803D]"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast.text}
          </span>
          <button type="button" onClick={() => setToast(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Status Tabs + Search */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
              statusFilter === "all"
                ? "bg-[#16A34A] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            All ({countsByStatus.all})
          </button>
          {ALL_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                statusFilter === st
                  ? "bg-[#16A34A] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {ORDER_STATUS_META[st].shortLabel} ({countsByStatus[st] ?? 0})
            </button>
          ))}
        </div>

        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search VEG-1001, phone, customer, or Dhaka area..."
            className="h-9 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-3 text-xs text-slate-900 focus:border-[#16A34A] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Order &amp; Time</th>
                <th className="px-3 py-3">Customer</th>
                <th className="px-3 py-3">Area &amp; Slot</th>
                <th className="px-3 py-3">Items</th>
                <th className="px-3 py-3">COD Total</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-4 py-3 text-right">Packing List</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 align-top">
                    <p className="font-mono text-sm font-extrabold text-slate-900">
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
                    <a
                      href={`tel:${order.customer_phone}`}
                      className="text-[#16A34A] hover:underline"
                    >
                      {order.customer_phone}
                    </a>
                  </td>

                  <td className="px-3 py-3 align-top">
                    <p className="font-bold text-slate-800">
                      {order.delivery_area}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {order.delivery_slot}
                    </p>
                  </td>

                  <td className="px-3 py-3 align-top text-slate-600">
                    {(order.order_items ?? []).length} items
                  </td>

                  <td className="px-3 py-3 align-top font-extrabold text-[#15803D]">
                    {formatBDT(order.total_amount)}
                  </td>

                  <td className="px-3 py-3 align-top">
                    <select
                      value={order.status}
                      disabled={updatingId === order.id}
                      onChange={(e) =>
                        handleStatusUpdate(
                          order.id,
                          e.target.value as OrderStatus
                        )
                      }
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold focus:outline-none ${
                        ORDER_STATUS_META[order.status].badgeClass
                      }`}
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_META[st].shortLabel}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="px-4 py-3 text-right align-top">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOrder(order);
                        setCheckedItems({});
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-[#DCFCE7]/60 px-3 py-1.5 text-[11px] font-bold text-[#15803D] transition hover:bg-[#DCFCE7]"
                    >
                      <ClipboardList className="h-3.5 w-3.5" />
                      Packing List
                    </button>
                  </td>
                </tr>
              ))}

              {filteredOrders.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    No orders found matching this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Itemized Packing List Slide-Over Drawer */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Packing list for ${selectedOrder.order_number}`}
        >
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setSelectedOrder(null)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-lg font-extrabold text-slate-900">
                    {selectedOrder.order_number}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      ORDER_STATUS_META[selectedOrder.status].badgeClass
                    }`}
                  >
                    {ORDER_STATUS_META[selectedOrder.status].label}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Itemized Vegetable Packing Sheet
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="scrollbar-thin flex-1 space-y-5 overflow-y-auto p-5">
              {/* Customer & Address Box */}
              <div className="space-y-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-900">
                    {selectedOrder.customer_name}
                  </span>
                  <a
                    href={`tel:${selectedOrder.customer_phone}`}
                    className="inline-flex items-center gap-1 font-bold text-[#16A34A] hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    {selectedOrder.customer_phone}
                  </a>
                </div>
                <div className="flex items-start gap-2 text-slate-600">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                  <span>
                    <strong>{selectedOrder.delivery_area}:</strong>{" "}
                    {selectedOrder.delivery_address}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                  <span>{selectedOrder.delivery_slot}</span>
                </div>
                {selectedOrder.notes && (
                  <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 font-medium text-amber-800">
                    Note: {selectedOrder.notes}
                  </p>
                )}
              </div>

              {/* Exact Weight Packing Checklist */}
              <div>
                <h3 className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  <PackageCheck className="h-4 w-4 text-[#16A34A]" />
                  Pack &amp; Weigh Checklist
                </h3>
                <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
                  {(selectedOrder.order_items ?? []).map((item) => {
                    const checked = Boolean(checkedItems[item.id]);
                    return (
                      <li
                        key={item.id}
                        onClick={() =>
                          setCheckedItems((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }))
                        }
                        className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm transition ${
                          checked ? "bg-[#DCFCE7]/50" : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {}}
                            className="h-4 w-4 accent-[#16A34A]"
                          />
                          <div>
                            <p
                              className={`font-bold ${
                                checked
                                  ? "text-[#15803D] line-through"
                                  : "text-slate-900"
                              }`}
                            >
                              {formatWeightAmount(
                                item.unit_label,
                                Number(item.quantity)
                              )}{" "}
                              — {item.product_name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.quantity} × {item.unit_label} @{" "}
                              {formatBDT(item.unit_price)}
                            </p>
                          </div>
                        </div>
                        <span className="font-bold text-slate-900">
                          {formatBDT(item.total_price)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Totals Breakdown */}
              <div className="space-y-1.5 rounded-2xl border border-emerald-200 bg-[#DCFCE7]/40 p-4 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-semibold">
                    {formatBDT(selectedOrder.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Fee</span>
                  <span className="font-semibold">
                    {Number(selectedOrder.delivery_fee) === 0
                      ? "FREE"
                      : formatBDT(selectedOrder.delivery_fee)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-emerald-200/80 pt-2 text-sm font-extrabold text-[#15803D]">
                  <span className="inline-flex items-center gap-1.5">
                    <Banknote className="h-4 w-4" />
                    Collect Cash (COD)
                  </span>
                  <span>{formatBDT(selectedOrder.total_amount)}</span>
                </div>
              </div>
            </div>

            {/* Footer Status Actions */}
            <div className="border-t border-slate-200 bg-white p-4">
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Update Order Status
              </label>
              <div className="flex flex-wrap gap-2">
                {ALL_STATUSES.map((st) => {
                  const active = selectedOrder.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      disabled={active || updatingId === selectedOrder.id}
                      onClick={() => handleStatusUpdate(selectedOrder.id, st)}
                      className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                        active
                          ? "bg-[#16A34A] text-white"
                          : "border border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-emerald-300 hover:text-[#15803D]"
                      } disabled:opacity-70`}
                    >
                      {ORDER_STATUS_META[st].shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
