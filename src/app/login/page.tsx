import { AuthClient } from "@/components/auth/AuthClient";
import { getSupabaseEnv } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const { isConfigured } = getSupabaseEnv();

  return (
    <AuthClient
      nextPath={params?.next}
      initialError={params?.error}
      isSupabaseConfigured={isConfigured}
    />
  );
}
