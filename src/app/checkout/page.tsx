import { CheckoutClient } from "@/components/checkout/CheckoutClient";
import { getCurrentUserProfile } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const { user, profile } = await getCurrentUserProfile();

  return (
    <CheckoutClient
      userProfile={profile}
      userEmail={user?.email ?? null}
    />
  );
}
