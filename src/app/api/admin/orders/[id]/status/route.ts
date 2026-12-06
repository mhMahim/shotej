import { NextResponse } from "next/server";
import { verifyAdminApi } from "@/lib/auth-server";
import type { OrderStatus } from "@/types/database";

const VALID_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "packing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdminApi();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  let body: { status?: string };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request JSON." },
      { status: 400 }
    );
  }

  const nextStatus = body.status as OrderStatus;
  if (!VALID_STATUSES.includes(nextStatus)) {
    return NextResponse.json(
      { error: "Invalid order status value." },
      { status: 400 }
    );
  }

  const { data: existingOrder, error: fetchError } = await auth.supabase
    .from("orders")
    .select("id, status, stock_deducted")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !existingOrder) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const wasStockDeducted = Boolean(existingOrder.stock_deducted);

  const { data: updatedOrder, error: updateError } = await auth.supabase
    .from("orders")
    .update({ status: nextStatus })
    .eq("id", id)
    .select(
      "*, order_items(id, order_id, product_id, product_name, unit_label, quantity, unit_price, total_price)"
    )
    .single();

  if (updateError) {
    return NextResponse.json(
      { error: updateError.message || "Failed to update order status." },
      { status: 400 }
    );
  }

  const stockChanged =
    (!wasStockDeducted && Boolean(updatedOrder.stock_deducted)) ||
    (wasStockDeducted && !updatedOrder.stock_deducted);

  return NextResponse.json({
    order: updatedOrder,
    stockUpdated: stockChanged,
  });
}
