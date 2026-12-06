"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { CATEGORY_ICON_OPTIONS } from "@/lib/constants";
import { slugify } from "@/lib/format";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { Category } from "@/types/database";

export function AdminCategoriesClient({
  initialCategories,
  productCounts,
}: {
  initialCategories: Category[];
  productCounts: Record<string, number>;
}) {
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [iconName, setIconName] = useState<string>("Sprout");
  const [sortOrder, setSortOrder] = useState("1");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setName("");
    setSlug("");
    setIconName("Sprout");
    setSortOrder(String(categories.length + 1));
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setIconName(cat.icon_name || "Sprout");
    setSortOrder(String(cat.sort_order));
    setIsActive(cat.is_active);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const finalSlug = slugify(slug || name);
    if (!name.trim() || !finalSlug) {
      setBanner({ type: "error", text: "Name and slug are required." });
      return;
    }

    setSaving(true);
    const payload = {
      name: name.trim(),
      slug: finalSlug,
      icon_name: iconName,
      sort_order: Math.max(0, Math.floor(Number(sortOrder) || 0)),
      is_active: isActive,
    };

    if (editing) {
      const { data, error } = await supabase
        .from("categories")
        .update(payload)
        .eq("id", editing.id)
        .select("*")
        .single();

      setSaving(false);
      if (error) {
        setBanner({ type: "error", text: error.message });
        return;
      }

      setCategories((prev) =>
        prev
          .map((c) => (c.id === editing.id ? (data as Category) : c))
          .sort((a, b) => a.sort_order - b.sort_order)
      );
      setModalOpen(false);
      setBanner({ type: "success", text: `Updated category "${data.name}".` });
    } else {
      const { data, error } = await supabase
        .from("categories")
        .insert(payload)
        .select("*")
        .single();

      setSaving(false);
      if (error) {
        setBanner({ type: "error", text: error.message });
        return;
      }

      setCategories((prev) =>
        [...prev, data as Category].sort((a, b) => a.sort_order - b.sort_order)
      );
      setModalOpen(false);
      setBanner({ type: "success", text: `Added category "${data.name}".` });
    }
  };

  const handleToggleActive = async (cat: Category) => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const { data, error } = await supabase
      .from("categories")
      .update({ is_active: !cat.is_active })
      .eq("id", cat.id)
      .select("*")
      .single();

    if (error) {
      setBanner({ type: "error", text: error.message });
      return;
    }

    setCategories((prev) =>
      prev.map((c) => (c.id === cat.id ? (data as Category) : c))
    );
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= categories.length) return;

    const current = categories[index];
    const neighbor = categories[targetIdx];
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const currentNewOrder = neighbor.sort_order;
    const neighborNewOrder =
      current.sort_order === neighbor.sort_order
        ? current.sort_order + direction
        : current.sort_order;

    const [r1, r2] = await Promise.all([
      supabase
        .from("categories")
        .update({ sort_order: currentNewOrder })
        .eq("id", current.id),
      supabase
        .from("categories")
        .update({ sort_order: neighborNewOrder })
        .eq("id", neighbor.id),
    ]);

    if (r1.error || r2.error) {
      setBanner({
        type: "error",
        text: r1.error?.message || r2.error?.message || "Reorder failed.",
      });
      return;
    }

    const updated = [...categories];
    updated[index] = { ...neighbor, sort_order: neighborNewOrder };
    updated[targetIdx] = { ...current, sort_order: currentNewOrder };
    setCategories(updated.sort((a, b) => a.sort_order - b.sort_order));
  };

  const handleDelete = async (cat: Category) => {
    const count = productCounts[cat.id] ?? 0;
    if (count > 0) {
      setBanner({
        type: "error",
        text: `Cannot delete "${cat.name}" while ${count} vegetable(s) belong to it. Move or delete those vegetables first, or hide the category instead.`,
      });
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", cat.id);

    if (error) {
      setBanner({ type: "error", text: error.message });
      return;
    }

    setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    setBanner({ type: "success", text: `Deleted category "${cat.name}".` });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Vegetable Categories
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Organize left-sidebar aisles, icons, sort order, and active status.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#15803D]"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </div>

      {banner && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-bold ${
            banner.type === "success"
              ? "border-emerald-200 bg-[#DCFCE7] text-[#15803D]"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Slug</th>
                <th className="px-3 py-3">Products</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((cat, idx) => (
                <tr key={cat.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3">
                    <div className="inline-flex items-center gap-1">
                      <span className="w-5 font-mono font-bold text-slate-500">
                        {cat.sort_order}
                      </span>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, -1)}
                        className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === categories.length - 1}
                        onClick={() => handleMove(idx, 1)}
                        className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  </td>

                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#15803D]">
                        <CategoryIcon name={cat.icon_name} className="h-4 w-4" />
                      </div>
                      <span className="font-bold text-slate-900">
                        {cat.name}
                      </span>
                    </div>
                  </td>

                  <td className="px-3 py-3 font-mono text-slate-500">
                    {cat.slug}
                  </td>

                  <td className="px-3 py-3 font-semibold text-slate-700">
                    {productCounts[cat.id] ?? 0}
                  </td>

                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(cat)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        cat.is_active
                          ? "bg-[#DCFCE7] text-[#15803D]"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {cat.is_active ? "Active" : "Hidden"}
                    </button>
                  </td>

                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-emerald-300 hover:text-[#15803D]"
                        title="Edit category"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete empty category"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setModalOpen(false)}
          />
          <form
            onSubmit={handleSave}
            className="relative z-10 w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editing ? "Edit Category" : "New Vegetable Category"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Category Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!editing) setSlug(slugify(val));
                }}
                placeholder="e.g. Organic Roots & Tubers"
                className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Slug *
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(slugify(e.target.value))}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 font-mono text-xs focus:border-[#16A34A] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Sort Order
                </label>
                <input
                  type="number"
                  min="0"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Icon
              </label>
              <div className="flex flex-wrap gap-2">
                {CATEGORY_ICON_OPTIONS.map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => setIconName(icon)}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      iconName === icon
                        ? "border-[#16A34A] bg-[#DCFCE7] text-[#15803D]"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    <CategoryIcon name={icon} className="h-3.5 w-3.5" />
                    {icon}
                  </button>
                ))}
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[#16A34A]"
              />
              Visible on Storefront
            </label>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#16A34A] px-5 py-2 text-xs font-bold text-white hover:bg-[#15803D]"
              >
                {saving ? "Saving..." : "Save Category"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
