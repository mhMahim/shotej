import { TrackOrderClient } from "@/components/track/TrackOrderClient";
import { isValidBDPhone, normalizeBDPhone } from "@/lib/constants";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { getCurrentUserProfile } from "@/lib/supabase/queries";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; phone?: string }>;
}) {
  const [{ user, profile }, params] = await Promise.all([
    getCurrentUserProfile(),
    searchParams,
  ]);

  const initialOrderNumber = (params?.order ?? "").trim().toUpperCase();
  const initialPhone = normalizeBDPhone(params?.phone ?? "");

  let initialOrder: Order | null = null;
  let initialLookupError: string | null = null;

  if (initialOrderNumber && initialPhone) {
    if (!isValidBDPhone(initialPhone)) {
      initialLookupError =
        "Please enter a valid 11-digit BD mobile number (e.g. 017XXXXXXXX).";
    } else if (getSupabaseEnv().isConfigured) {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase.rpc("track_cod_order", {
          p_order_number: initialOrderNumber,
          p_customer_phone: initialPhone,
        });
        if (error) {
          initialLookupError = error.message;
        } else if (!data) {
          initialLookupError =
            "No order matched that Order Number and Phone Number combination.";
        } else {
          initialOrder = data as Order;
        }
      }
    }
  }

  return (
    <TrackOrderClient
      initialOrderNumber={initialOrderNumber}
      initialPhone={initialPhone}
      initialOrder={initialOrder}
      initialLookupError={initialLookupError}
      userProfile={profile}
      userEmail={user?.email ?? null}
    />
  );
}
