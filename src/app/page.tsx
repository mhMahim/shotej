import { StorefrontClient } from "@/components/store/StorefrontClient";
import {
  getCurrentUserProfile,
  getStorefrontCatalog,
} from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ auth_error?: string }>;
}) {
  const [{ categories, products, isUsingFallback, configNote }, { user, profile }, params] =
    await Promise.all([
      getStorefrontCatalog(),
      getCurrentUserProfile(),
      searchParams,
    ]);

  return (
    <StorefrontClient
      categories={categories}
      products={products}
      isUsingFallback={isUsingFallback}
      configNote={configNote}
      userProfile={profile}
      userEmail={user?.email ?? null}
      authError={params?.auth_error ?? null}
    />
  );
}
