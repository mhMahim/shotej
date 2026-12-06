"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  LogOut,
  MapPin,
  PackageSearch,
  Phone,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";
import { Header } from "@/components/store/Header";
import {
  DHAKA_DELIVERY_AREAS,
  ORDER_STATUS_META,
  isValidBDPhone,
  normalizeBDPhone,
} from "@/lib/constants";
import { formatBDT, formatDateBD } from "@/lib/format";
import { formatWeightAmount } from "@/lib/pack-options";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { Order, Profile } from "@/types/database";

export function AccountClient({
  userEmail,
  initialProfile,
  orders,
}: {
  userEmail: string;
  initialProfile: Profile | null;
  orders: Order[];
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialProfile?.full_name ?? "");
  const [phone, setPhone] = useState(initialProfile?.phone ?? "");
  const [deliveryArea, setDeliveryArea] = useState(
    initialProfile?.delivery_area || DHAKA_DELIVERY_AREAS[0]
  );
  const [address, setAddress] = useState(initialProfile?.address ?? "");
  const [saving, setSaving] = useState(false);
  const [statusNote, setStatusNote] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusNote(null);

    const cleanPhone = normalizeBDPhone(phone);
    if (cleanPhone && !isValidBDPhone(cleanPhone)) {
      setStatusNote({
        type: "error",
        text: "Please enter a valid 11-digit BD mobile number (01XXXXXXXXX).",
      });
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase || !initialProfile) return;

    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
        phone: cleanPhone || null,
        delivery_area: deliveryArea,
        address: address.trim() || null,
      })
      .eq("id", initialProfile.id);

    setSaving(false);

    if (error) {
      setStatusNote({ type: "error", text: error.message });
    } else {
      setStatusNote({
        type: "success",
        text: "Your Dhaka delivery details were saved.",
      });
      router.refresh();
    }
  };

  const handleSignOut = async () => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Header
        showSearchAndCategories={false}
        userProfile={initialProfile}
        userEmail={userEmail}
      />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-[#16A34A]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Vegetable Market
          </Link>

          <div className="flex items-center gap-2">
            {initialProfile?.role === "admin" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#DCFCE7] px-3.5 py-2 text-xs font-bold text-[#15803D] hover:bg-emerald-200/80"
              >
                <ShieldCheck className="h-4 w-4" />
                Open Admin Panel
              </Link>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Profile Settings */}
          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:col-span-5"
          >
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#16A34A]">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-extrabold text-slate-900">
                  My Profile
                </h1>
                <p className="text-xs text-slate-500">{userEmail}</p>
              </div>
            </div>

            {statusNote && (
              <div
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  statusNote.type === "success"
                    ? "border-emerald-200 bg-[#DCFCE7] text-[#15803D]"
                    : "border-rose-200 bg-rose-50 text-rose-700"
                }`}
              >
                {statusNote.type === "success" && (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                <span>{statusNote.text}</span>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Phone className="h-3.5 w-3.5 text-[#16A34A]" />
                BD Mobile Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01712345678"
                className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
                Default Dhaka Area
              </label>
              <select
                value={deliveryArea}
                onChange={(e) => setDeliveryArea(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
              >
                {DHAKA_DELIVERY_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Saved Address
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House, Road, Flat number"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] text-xs font-bold text-white transition hover:bg-[#15803D] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Delivery Info"}
            </button>
          </form>

          {/* Past COD Orders */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:col-span-7">
            <h2 className="border-b border-slate-100 pb-3.5 text-base font-extrabold text-slate-900">
              My Fresh COD Orders ({orders.length})
            </h2>

            {orders.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm font-medium text-slate-500">
                  You haven&apos;t placed any vegetable orders while signed in
                  yet.
                </p>
                <Link
                  href="/"
                  className="mt-4 inline-flex rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:bg-[#15803D]"
                >
                  Start Shopping
                </Link>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-slate-200/90 bg-[#F8FAFC] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-extrabold text-slate-900">
                          {order.order_number}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                            ORDER_STATUS_META[order.status].badgeClass
                          }`}
                        >
                          {ORDER_STATUS_META[order.status].shortLabel}
                        </span>
                      </div>
                      <span className="text-sm font-extrabold text-[#15803D]">
                        {formatBDT(order.total_amount)}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-slate-500">
                      {formatDateBD(order.created_at)} • {order.delivery_area} •{" "}
                      {order.delivery_slot}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5">
                      <span className="text-xs text-slate-600">
                        {(order.order_items ?? [])
                          .map(
                            (i) =>
                              `${formatWeightAmount(
                                i.unit_label,
                                Number(i.quantity)
                              )} ${i.product_name}`
                          )
                          .slice(0, 3)
                          .join(", ")}
                        {(order.order_items?.length ?? 0) > 3
                          ? ` +${(order.order_items?.length ?? 0) - 3} more`
                          : ""}
                      </span>

                      <Link
                        href={`/track-order?order=${encodeURIComponent(
                          order.order_number
                        )}&phone=${encodeURIComponent(order.customer_phone)}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#16A34A] hover:underline"
                      >
                        <PackageSearch className="h-3.5 w-3.5" />
                        Live Track
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
