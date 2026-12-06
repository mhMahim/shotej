export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

  const isPlaceholder =
    url.includes("your-project-ref") ||
    anonKey.includes("your-supabase-anon-key");

  const isValidUrl = /^https?:\/\/.+/.test(url);

  const isConfigured =
    Boolean(url) && Boolean(anonKey) && isValidUrl && !isPlaceholder;

  return {
    url,
    anonKey,
    isConfigured,
  };
}
