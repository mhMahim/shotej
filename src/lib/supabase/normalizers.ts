import type { Product } from "@/types/database";

export function normalizeProductRow(raw: Record<string, unknown>): Product {
  return {
    id: String(raw.id),
    category_id: String(raw.category_id),
    name: String(raw.name),
    slug: String(raw.slug),
    description: raw.description ? String(raw.description) : null,
    unit_label: String(raw.unit_label),
    weight_tolerance: raw.weight_tolerance ? String(raw.weight_tolerance) : null,
    price: Number(raw.price ?? 0),
    discount_price:
      raw.discount_price !== null && raw.discount_price !== undefined
        ? Number(raw.discount_price)
        : null,
    stock_quantity: Number(raw.stock_quantity ?? 0),
    is_fresh_today: Boolean(raw.is_fresh_today),
    image_url: raw.image_url ? String(raw.image_url) : null,
    is_active: Boolean(raw.is_active),
    created_at: raw.created_at ? String(raw.created_at) : undefined,
    categories: (raw.categories as Product["categories"]) ?? null,
  };
}
