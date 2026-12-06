import type { NextRequest } from "next/server";
import { updateSessionAndProtectRoutes } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSessionAndProtectRoutes(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static assets and public vegetable SVGs.
     */
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
