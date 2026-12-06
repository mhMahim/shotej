import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdminServer } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { user, profile } = await requireAdminServer();

  return (
    <AdminShell
      adminName={profile.full_name || "Admin"}
      adminEmail={user.email || ""}
    >
      {children}
    </AdminShell>
  );
}
