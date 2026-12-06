"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Check,
  Edit3,
  ImagePlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { formatBDT, slugify } from "@/lib/format";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { normalizeProductRow } from "@/lib/supabase/normalizers";
import type { Category, Product } from "@/types/database";

interface InlineDraft {
  price: string;
  discount_price: string;
  stock_quantity: string;
  is_fresh_today: boolean;
  is_active: boolean;
}

interface ProductFormState {
  id?: string;
  name: string;
  slug: string;
  category_id: string;
  description: string;
  unit_label: string;
  weight_tolerance: string;
  price: string;
  discount_price: string;
  stock_quantity: string;
  is_fresh_today: boolean;
  is_active: boolean;
  image_url: string;
}

export function AdminProductsClient({
  initialProducts,
  categories,
  initialFilter,
}: {
  initialProducts: Product[];
  categories: Category[];
  initialFilter?: string;
}) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [stockFilter, setStockFilter] = useState<"all" | "low_stock" | "out">(
    initialFilter === "low_stock" ? "low_stock" : "all"
  );

  // Per-row inline drafts for rapid morning bazaar price & stock updates
  const [drafts, setDrafts] = useState<Record<string, InlineDraft>>({});
  const [savingRowId, setSavingRowId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Modal state for Create / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submittingModal, setSubmittingModal] = useState(false);
  const [formState, setFormState] = useState<ProductFormState>({
    name: "",
    slug: "",
    category_id: categories[0]?.id ?? "",
    description: "",
    unit_label: "500 gm",
    weight_tolerance: "± 25 gm",
    price: "",
    discount_price: "",
    stock_quantity: "25",
    is_fresh_today: true,
    is_active: true,
    image_url: "/images/vegetables/lal-alu.svg",
  });

  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.category_id !== categoryFilter) {
        return false;
      }
      if (stockFilter === "low_stock" && p.stock_quantity >= 10) return false;
      if (stockFilter === "out" && p.stock_quantity > 0) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.slug.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, search, categoryFilter, stockFilter]);

  const getRowDraft = (p: Product): InlineDraft =>
    drafts[p.id] ?? {
      price: String(p.price),
      discount_price:
        p.discount_price !== null && p.discount_price !== undefined
          ? String(p.discount_price)
          : "",
      stock_quantity: String(p.stock_quantity),
      is_fresh_today: p.is_fresh_today,
      is_active: p.is_active,
    };

  const updateRowDraft = (
    p: Product,
    patch: Partial<InlineDraft>
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [p.id]: {
        ...getRowDraft(p),
        ...patch,
      },
    }));
  };

  const isRowDirty = (p: Product) => {
    const d = drafts[p.id];
    if (!d) return false;
    const origDisc =
      p.discount_price !== null && p.discount_price !== undefined
        ? String(p.discount_price)
        : "";
    return (
      d.price !== String(p.price) ||
      d.discount_price !== origDisc ||
      d.stock_quantity !== String(p.stock_quantity) ||
      d.is_fresh_today !== p.is_fresh_today ||
      d.is_active !== p.is_active
    );
  };

  const handleSaveInlineRow = async (p: Product) => {
    const draft = getRowDraft(p);
    const priceNum = Number(draft.price);
    const discountNum =
      draft.discount_price.trim() === "" ? null : Number(draft.discount_price);
    const stockNum = Math.round(Number(draft.stock_quantity) * 100) / 100;

    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setBanner({ type: "error", text: `Invalid regular price for ${p.name}.` });
      return;
    }
    if (
      discountNum !== null &&
      (!Number.isFinite(discountNum) || discountNum < 0 || discountNum >= priceNum)
    ) {
      setBanner({
        type: "error",
        text: `Discount price for ${p.name} must be less than regular price.`,
      });
      return;
    }
    if (!Number.isFinite(stockNum) || stockNum < 0) {
      setBanner({ type: "error", text: `Invalid stock quantity for ${p.name}.` });
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setSavingRowId(p.id);
    setBanner(null);

    const { data, error } = await supabase
      .from("products")
      .update({
        price: priceNum,
        discount_price: discountNum,
        stock_quantity: stockNum,
        is_fresh_today: draft.is_fresh_today,
        is_active: draft.is_active,
      })
      .eq("id", p.id)
      .select("*")
      .single();

    setSavingRowId(null);

    if (error) {
      setBanner({ type: "error", text: error.message });
      return;
    }

    const normalized = normalizeProductRow(data as Record<string, unknown>);
    setProducts((prev) =>
      prev.map((item) => (item.id === p.id ? normalized : item))
    );
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[p.id];
      return next;
    });
    setBanner({
      type: "success",
      text: `Updated ${normalized.name} (${formatBDT(
        normalized.discount_price ?? normalized.price
      )}, stock: ${normalized.stock_quantity}).`,
    });
  };

  const openCreateModal = () => {
    setFormState({
      name: "",
      slug: "",
      category_id: categories[0]?.id ?? "",
      description: "",
      unit_label: "500 gm",
      weight_tolerance: "± 25 gm",
      price: "",
      discount_price: "",
      stock_quantity: "30",
      is_fresh_today: true,
      is_active: true,
      image_url: "/images/vegetables/lal-alu.svg",
    });
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setFormState({
      id: p.id,
      name: p.name,
      slug: p.slug,
      category_id: p.category_id,
      description: p.description ?? "",
      unit_label: p.unit_label,
      weight_tolerance: p.weight_tolerance ?? "",
      price: String(p.price),
      discount_price:
        p.discount_price !== null && p.discount_price !== undefined
          ? String(p.discount_price)
          : "",
      stock_quantity: String(p.stock_quantity),
      is_fresh_today: p.is_fresh_today,
      is_active: p.is_active,
      image_url: p.image_url ?? "",
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (file: File) => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setUploadingImage(true);
    setBanner(null);

    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const safeName = slugify(formState.name || "vegetable") || "vegetable";
      const filePath = `${safeName}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        setBanner({
          type: "error",
          text: `Storage upload failed: ${uploadError.message}`,
        });
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("product-images").getPublicUrl(filePath);

      setFormState((prev) => ({ ...prev, image_url: publicUrl }));
      setBanner({
        type: "success",
        text: "Image uploaded to Supabase Storage (product-images).",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);

    const priceNum = Number(formState.price);
    const discountNum =
      formState.discount_price.trim() === ""
        ? null
        : Number(formState.discount_price);
    const stockNum = Math.round(Number(formState.stock_quantity) * 100) / 100;
    const finalSlug = slugify(formState.slug || formState.name);

    if (!formState.name.trim() || !finalSlug) {
      setBanner({ type: "error", text: "Vegetable name and slug are required." });
      return;
    }
    if (!formState.category_id) {
      setBanner({ type: "error", text: "Please choose a category." });
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setBanner({ type: "error", text: "Please enter a valid price in ৳." });
      return;
    }
    if (
      discountNum !== null &&
      (!Number.isFinite(discountNum) || discountNum < 0 || discountNum >= priceNum)
    ) {
      setBanner({
        type: "error",
        text: "Discount price must be lower than regular price.",
      });
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setSubmittingModal(true);
    const payload = {
      name: formState.name.trim(),
      slug: finalSlug,
      category_id: formState.category_id,
      description: formState.description.trim() || null,
      unit_label: formState.unit_label.trim(),
      weight_tolerance: formState.weight_tolerance.trim() || null,
      price: priceNum,
      discount_price: discountNum,
      stock_quantity: Math.max(0, stockNum),
      is_fresh_today: formState.is_fresh_today,
      is_active: formState.is_active,
      image_url: formState.image_url.trim() || null,
    };

    if (formState.id) {
      const { data, error } = await supabase
        .from("products")
        .update(payload)
        .eq("id", formState.id)
        .select("*")
        .single();

      setSubmittingModal(false);
      if (error) {
        setBanner({ type: "error", text: error.message });
        return;
      }

      const normalized = normalizeProductRow(data as Record<string, unknown>);
      setProducts((prev) =>
        prev.map((p) => (p.id === normalized.id ? normalized : p))
      );
      setModalOpen(false);
      setBanner({ type: "success", text: `Saved changes to ${normalized.name}.` });
    } else {
      const { data, error } = await supabase
        .from("products")
        .insert(payload)
        .select("*")
        .single();

      setSubmittingModal(false);
      if (error) {
        setBanner({ type: "error", text: error.message });
        return;
      }

      const normalized = normalizeProductRow(data as Record<string, unknown>);
      setProducts((prev) => [normalized, ...prev]);
      setModalOpen(false);
      setBanner({
        type: "success",
        text: `Added ${normalized.name} to the fresh catalog.`,
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingProduct) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", deletingProduct.id);

    if (error) {
      setBanner({ type: "error", text: error.message });
    } else {
      setProducts((prev) => prev.filter((p) => p.id !== deletingProduct.id));
      setBanner({
        type: "success",
        text: `Deleted ${deletingProduct.name}.`,
      });
    }
    setDeletingProduct(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Vegetable Inventory &amp; Daily Prices
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Inline-update morning bazaar prices (৳), stock quantities, &ldquo;Fresh
            Today&rdquo; tags, or upload photos to Supabase Storage.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#15803D]"
        >
          <Plus className="h-4 w-4" />
          Add Vegetable
        </button>
      </div>

      {banner && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold ${
            banner.type === "success"
              ? "border-emerald-200 bg-[#DCFCE7] text-[#15803D]"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="rounded p-0.5 hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter vegetables by name..."
            className="h-9 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-3 text-xs text-slate-900 focus:border-[#16A34A] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-semibold text-slate-700 focus:border-[#16A34A] focus:outline-none"
        >
          <option value="all">All Categories ({products.length})</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={stockFilter}
          onChange={(e) =>
            setStockFilter(e.target.value as "all" | "low_stock" | "out")
          }
          className="h-9 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-semibold text-slate-700 focus:border-[#16A34A] focus:outline-none"
        >
          <option value="all">All Stock Levels</option>
          <option value="low_stock">Low Stock (&lt; 10)</option>
          <option value="out">Out of Stock (0)</option>
        </select>
      </div>

      {/* Inventory Table with Quick Inline Edits */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Vegetable</th>
                <th className="px-3 py-3">Category &amp; Pack</th>
                <th className="px-3 py-3">Price (৳)</th>
                <th className="px-3 py-3">Offer (৳)</th>
                <th className="px-3 py-3">Stock</th>
                <th className="px-3 py-3 text-center">Fresh Today</th>
                <th className="px-3 py-3 text-center">Active</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.map((p) => {
                const draft = getRowDraft(p);
                const dirty = isRowDirty(p);
                const lowStock = Number(draft.stock_quantity) < 10;

                return (
                  <tr
                    key={p.id}
                    className={
                      dirty ? "bg-[#DCFCE7]/30" : "hover:bg-[#F8FAFC]/80"
                    }
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Image
                          src={p.image_url || "/images/vegetables/lal-alu.svg"}
                          alt={p.name}
                          width={44}
                          height={44}
                          unoptimized
                          className="h-11 w-11 shrink-0 rounded-xl border border-slate-100 bg-slate-50 object-cover"
                        />
                        <div>
                          <p className="font-bold text-slate-900">{p.name}</p>
                          <p className="text-[11px] text-slate-400">
                            /{p.slug}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-700">
                        {categoryMap.get(p.category_id)?.split(" (")[0] ?? "—"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {p.unit_label}
                        {p.weight_tolerance ? ` (${p.weight_tolerance})` : ""}
                      </p>
                    </td>

                    <td className="px-3 py-3">
                      <input
                        type="number"
                        step="1"
                        min="0"
                        value={draft.price}
                        onChange={(e) =>
                          updateRowDraft(p, { price: e.target.value })
                        }
                        className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold text-slate-900 focus:border-[#16A34A] focus:outline-none"
                      />
                    </td>

                    <td className="px-3 py-3">
                      <input
                        type="number"
                        step="1"
                        min="0"
                        placeholder="—"
                        value={draft.discount_price}
                        onChange={(e) =>
                          updateRowDraft(p, { discount_price: e.target.value })
                        }
                        className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-[#15803D] placeholder:text-slate-300 focus:border-[#16A34A] focus:outline-none"
                      />
                    </td>

                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          value={draft.stock_quantity}
                          onChange={(e) =>
                            updateRowDraft(p, {
                              stock_quantity: e.target.value,
                            })
                          }
                          className={`h-8 w-16 rounded-lg border px-2 text-xs font-bold focus:outline-none ${
                            lowStock
                              ? "border-amber-300 bg-amber-50 text-amber-900"
                              : "border-slate-200 bg-white text-slate-900"
                          }`}
                        />
                        {lowStock && (
                          <AlertTriangle
                            className="h-3.5 w-3.5 text-amber-600"
                            aria-label="Low stock"
                          />
                        )}
                      </div>
                    </td>

                    <td className="px-3 py-3 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          updateRowDraft(p, {
                            is_fresh_today: !draft.is_fresh_today,
                          })
                        }
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                          draft.is_fresh_today
                            ? "bg-[#DCFCE7] text-[#15803D]"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <Sparkles className="h-3 w-3" />
                        {draft.is_fresh_today ? "Yes" : "No"}
                      </button>
                    </td>

                    <td className="px-3 py-3 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          updateRowDraft(p, { is_active: !draft.is_active })
                        }
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                          draft.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {draft.is_active ? "Visible" : "Hidden"}
                      </button>
                    </td>

                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {dirty && (
                          <button
                            type="button"
                            disabled={savingRowId === p.id}
                            onClick={() => handleSaveInlineRow(p)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#15803D] disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" />
                            {savingRowId === p.id ? "Saving" : "Save"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-emerald-300 hover:text-[#15803D]"
                          title="Edit full details"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingProduct(p)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete vegetable"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredProducts.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    No vegetables match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Vegetable Modal */}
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
            onSubmit={handleSaveModal}
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-extrabold text-slate-900">
                {formState.id ? "Edit Vegetable" : "Add New Fresh Vegetable"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Vegetable Name *
                </label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormState((prev) => ({
                      ...prev,
                      name: val,
                      slug: prev.id ? prev.slug : slugify(val),
                    }));
                  }}
                  placeholder="e.g. Deshi Peyaj (Local Onion)"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  URL Slug *
                </label>
                <input
                  type="text"
                  required
                  value={formState.slug}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      slug: slugify(e.target.value),
                    }))
                  }
                  placeholder="deshi-peyaj"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 font-mono text-xs focus:border-[#16A34A] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Category *
                </label>
                <select
                  value={formState.category_id}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      category_id: e.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Unit Label *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.unit_label}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        unit_label: e.target.value,
                      }))
                    }
                    placeholder="500 gm"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Weight Tolerance
                  </label>
                  <input
                    type="text"
                    value={formState.weight_tolerance}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        weight_tolerance: e.target.value,
                      }))
                    }
                    placeholder="± 25 gm"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Price (৳) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formState.price}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        price: e.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm font-bold focus:border-[#16A34A] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Discount (৳)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formState.discount_price}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        discount_price: e.target.value,
                      }))
                    }
                    placeholder="Optional"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Stock Qty *
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    required
                    value={formState.stock_quantity}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        stock_quantity: e.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm font-bold focus:border-[#16A34A] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={formState.description}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Farm origin, cooking notes, and freshness details..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm focus:border-[#16A34A] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Direct Supabase Storage Image Upload */}
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 sm:col-span-2">
                <label className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <ImagePlus className="h-4 w-4 text-[#16A34A]" />
                  Vegetable Photo (Supabase Storage: product-images)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <Image
                    src={
                      formState.image_url || "/images/vegetables/lal-alu.svg"
                    }
                    alt="Preview"
                    width={80}
                    height={64}
                    unoptimized
                    className="h-16 w-20 rounded-xl border border-slate-200 bg-white object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-bold text-[#15803D] hover:bg-[#DCFCE7]">
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingImage
                        ? "Uploading..."
                        : "Upload to Supabase Storage"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="hidden"
                        disabled={uploadingImage}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleImageUpload(file);
                        }}
                      />
                    </label>
                    <input
                      type="text"
                      value={formState.image_url}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          image_url: e.target.value,
                        }))
                      }
                      placeholder="Or paste image URL / local /images/vegetables/..."
                      className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-[#16A34A] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-6 sm:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={formState.is_fresh_today}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        is_fresh_today: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded accent-[#16A34A]"
                  />
                  Mark as &ldquo;Fresh Today&rdquo;
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={formState.is_active}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        is_active: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded accent-[#16A34A]"
                  />
                  Visible in Customer Storefront
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingModal || uploadingImage}
                className="rounded-xl bg-[#16A34A] px-5 py-2 text-xs font-bold text-white hover:bg-[#15803D] disabled:opacity-50"
              >
                {submittingModal
                  ? "Saving..."
                  : formState.id
                  ? "Save Changes"
                  : "Create Vegetable"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {deletingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setDeletingProduct(null)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">
              Delete {deletingProduct.name}?
            </h3>
            <p className="mt-1.5 text-xs text-slate-600">
              This permanently removes the product from your inventory. Past COD
              order records will keep their saved item snapshots.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Delete Vegetable
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
