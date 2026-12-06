import { NextResponse } from "next/server";
import { isValidBDPhone, normalizeBDPhone } from "@/lib/constants";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderNumber = (searchParams.get("order_number") ?? "").trim().toUpperCase();
  const customerPhone = normalizeBDPhone(searchParams.get("phone") ?? "");

  if (!orderNumber) {
    return NextResponse.json(
      { error: "Please enter your order number (e.g. VEG-1001)." },
      { status: 400 }
    );
  }

  if (!isValidBDPhone(customerPhone)) {
    return NextResponse.json(
      {
        error:
          "Please enter the 11-digit Bangladesh phone number used on the order (e.g. 017XXXXXXXX).",
      },
      { status: 400 }
    );
  }

  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return NextResponse.json(
      {
        error:
          "Supabase is not configured yet. Connect Supabase in .env.local to track live orders.",
      },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Unable to initialize Supabase client." },
      { status: 503 }
    );
  }

  const { data, error } = await supabase.rpc("track_cod_order", {
    p_order_number: orderNumber,
    p_customer_phone: customerPhone,
  });

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to look up order." },
      { status: 400 }
    );
  }

  if (!data) {
    return NextResponse.json(
      {
        error:
          "No order matched that Order Number and Phone Number combination.",
      },
      { status: 404 }
    );
  }

  return NextResponse.json({ order: data });
}
