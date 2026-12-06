import { NextResponse } from "next/server";
import { isValidBDPhone, normalizeBDPhone } from "@/lib/constants";
import { roundQty } from "@/lib/pack-options";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

interface CheckoutItemPayload {
  productId: string;
  quantity: number;
}

export async function POST(request: Request) {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return NextResponse.json(
      {
        error:
          "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local and run supabase/schema.sql.",
      },
      { status: 503 }
    );
  }

  let body: {
    customerName?: string;
    customerPhone?: string;
    deliveryAddress?: string;
    deliveryArea?: string;
    deliverySlot?: string;
    notes?: string;
    items?: CheckoutItemPayload[];
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const customerName = (body.customerName ?? "").trim();
  const customerPhone = normalizeBDPhone(body.customerPhone ?? "");
  const deliveryAddress = (body.deliveryAddress ?? "").trim();
  const deliveryArea = (body.deliveryArea ?? "").trim();
  const deliverySlot = (body.deliverySlot ?? "").trim();
  const notes = (body.notes ?? "").trim();
  const items = Array.isArray(body.items) ? body.items : [];

  if (customerName.length < 2) {
    return NextResponse.json(
      { error: "Please enter your full name." },
      { status: 400 }
    );
  }

  if (!isValidBDPhone(customerPhone)) {
    return NextResponse.json(
      {
        error:
          "Please enter a valid 11-digit Bangladesh mobile number (e.g. 01712345678).",
      },
      { status: 400 }
    );
  }

  if (deliveryAddress.length < 5) {
    return NextResponse.json(
      { error: "Please enter your full house, road, and flat/sector address." },
      { status: 400 }
    );
  }

  if (!deliveryArea || !deliverySlot) {
    return NextResponse.json(
      { error: "Please select both a Dhaka delivery area and delivery slot." },
      { status: 400 }
    );
  }

  if (items.length === 0) {
    return NextResponse.json(
      { error: "Your shopping bag is empty." },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Unable to initialize Supabase client." },
      { status: 503 }
    );
  }

  const rpcItems = items.map((item) => ({
    product_id: item.productId,
    quantity: roundQty(Number(item.quantity)),
  }));

  const { data, error } = await supabase.rpc("place_cod_order", {
    p_customer_name: customerName,
    p_customer_phone: customerPhone,
    p_delivery_address: deliveryAddress,
    p_delivery_area: deliveryArea,
    p_delivery_slot: deliverySlot,
    p_notes: notes || null,
    p_items: rpcItems,
  });

  if (error) {
    return NextResponse.json(
      { error: error.message || "Could not place COD order." },
      { status: 400 }
    );
  }

  return NextResponse.json({ order: data }, { status: 201 });
}
