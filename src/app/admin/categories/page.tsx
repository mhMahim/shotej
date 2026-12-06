import { AdminCategoriesClient } from "@/components/admin/AdminCategoriesClient";
import { requireAdminServer } from "@/lib/auth-server";
import type { Category } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const { supabase } = await requireAdminServer();

  const [catsRes, prodsRes] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase.from("products").select("category_id"),
  ]);

  const counts: Record<string, number> = {};
  for (const p of prodsRes.data ?? []) {
    if (p.category_id) {
      counts[p.category_id] = (counts[p.category_id] ?? 0) + 1;
    }
  }

  return (
    <AdminCategoriesClient
      initialCategories={(catsRes.data ?? []) as Category[]}
      productCounts={counts}
    />
  );
}
