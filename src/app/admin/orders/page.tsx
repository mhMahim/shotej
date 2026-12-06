import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient";
import { requireAdminServer } from "@/lib/auth-server";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const { supabase } = await requireAdminServer();

  const { data } = await supabase
    .from("orders")
    .select(
      "*, order_items(id, order_id, product_id, product_name, unit_label, quantity, unit_price, total_price)"
    )
    .order("created_at", { ascending: false });

  return <AdminOrdersClient initialOrders={(data ?? []) as Order[]} />;
}
