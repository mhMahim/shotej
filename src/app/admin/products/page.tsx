import { AdminProductsClient } from "@/components/admin/AdminProductsClient";
import { requireAdminServer } from "@/lib/auth-server";
import { normalizeProductRow } from "@/lib/supabase/queries";
import type { Category } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const [{ supabase }, params] = await Promise.all([
    requireAdminServer(),
    searchParams,
  ]);

  const [productsRes, categoriesRes] = await Promise.all([
    supabase.from("products").select("*").order("name", { ascending: true }),
    supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true }),
  ]);

  const products = (productsRes.data ?? []).map((row) =>
    normalizeProductRow(row as Record<string, unknown>)
  );
  const categories = (categoriesRes.data ?? []) as Category[];

  return (
    <AdminProductsClient
      initialProducts={products}
      categories={categories}
      initialFilter={params?.filter}
    />
  );
}
