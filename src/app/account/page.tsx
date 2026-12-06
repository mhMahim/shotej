import { redirect } from "next/navigation";
import { AccountClient } from "@/components/auth/AccountClient";
import { getCurrentUserProfile } from "@/lib/supabase/queries";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const { user, profile } = await getCurrentUserProfile();

  if (!user) {
    redirect("/login?next=/account");
  }

  const supabase = await createServerSupabaseClient();
  let orders: Order[] = [];

  if (supabase) {
    const { data } = await supabase
      .from("orders")
      .select(
        "*, order_items(id, order_id, product_id, product_name, unit_label, quantity, unit_price, total_price)"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    orders = (data ?? []) as Order[];
  }

  return (
    <AccountClient
      userEmail={user.email ?? ""}
      initialProfile={profile}
      orders={orders}
    />
  );
}
