import { SEED_CATEGORIES, SEED_PRODUCTS } from "@/data/seed-catalog";
import type { Category, Product, Profile } from "@/types/database";
import { getSupabaseEnv } from "./env";
import { normalizeProductRow } from "./normalizers";
import { createServerSupabaseClient } from "./server";

export { normalizeProductRow };

export async function getStorefrontCatalog(): Promise<{
  categories: Category[];
  products: Product[];
  isUsingFallback: boolean;
  configNote?: string;
}> {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return {
      categories: SEED_CATEGORIES,
      products: SEED_PRODUCTS,
      isUsingFallback: true,
      configNote:
        "Preview Mode: Showing Bangladeshi vegetable seed catalog. Connect Supabase in .env.local for live database & COD checkout.",
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      categories: SEED_CATEGORIES,
      products: SEED_PRODUCTS,
      isUsingFallback: true,
    };
  }

  const [catRes, prodRes] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug, icon_name, sort_order, is_active")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("products")
      .select(
        "id, category_id, name, slug, description, unit_label, weight_tolerance, price, discount_price, stock_quantity, is_fresh_today, image_url, is_active, created_at"
      )
      .eq("is_active", true)
      .order("is_fresh_today", { ascending: false })
      .order("name", { ascending: true }),
  ]);

  if (catRes.error || prodRes.error) {
    return {
      categories: SEED_CATEGORIES,
      products: SEED_PRODUCTS,
      isUsingFallback: true,
      configNote:
        "Supabase schema not initialized yet. Run supabase/schema.sql in your Supabase SQL Editor.",
    };
  }

  return {
    categories: (catRes.data ?? []) as Category[],
    products: (prodRes.data ?? []).map((row) =>
      normalizeProductRow(row as Record<string, unknown>)
    ),
    isUsingFallback: false,
  };
}

export async function getCurrentUserProfile(): Promise<{
  user: { id: string; email: string | null } | null;
  profile: Profile | null;
}> {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return { user: null, profile: null };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { user: null, profile: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, phone, address, delivery_area, role, created_at")
    .eq("id", user.id)
    .maybeSingle();

  return {
    user: { id: user.id, email: user.email ?? null },
    profile: (profile as Profile | null) ?? null,
  };
}
