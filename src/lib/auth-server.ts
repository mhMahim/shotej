import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "./supabase/queries";
import { createServerSupabaseClient } from "./supabase/server";

export async function requireAdminServer() {
  const { user, profile } = await getCurrentUserProfile();
  if (!user) {
    redirect("/login?next=/admin");
  }
  if (!profile || profile.role !== "admin") {
    redirect("/?auth_error=admin_required");
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    redirect("/login?error=supabase_not_configured");
  }

  return { supabase, user, profile };
}

export async function verifyAdminApi() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { error: "Supabase is not configured.", status: 503 as const };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required.", status: 401 as const };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "admin") {
    return { error: "Admin privileges required.", status: 403 as const };
  }

  return { supabase, user, profile };
}
