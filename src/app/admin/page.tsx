import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { requireAdminServer } from "@/lib/auth-server";
import { normalizeProductRow } from "@/lib/supabase/queries";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const { supabase } = await requireAdminServer();

  const [ordersRes, lowStockRes] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "*, order_items(id, order_id, product_id, product_name, unit_label, quantity, unit_price, total_price)"
      )
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("products")
      .select("*")
      .lt("stock_quantity", 10)
      .order("stock_quantity", { ascending: true }),
  ]);

  const orders = (ordersRes.data ?? []) as Order[];
  const lowStockProducts = (lowStockRes.data ?? []).map((row) =>
    normalizeProductRow(row as Record<string, unknown>)
  );

  return (
    <AdminDashboardClient
      initialOrders={orders}
      lowStockProducts={lowStockProducts}
    />
  );
}
