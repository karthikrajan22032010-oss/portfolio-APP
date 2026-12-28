import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { getServerAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getServerAdmin().catch(() => null);
  if (!admin) {
    redirect("/admin/login");
  }
  return <AdminShell username={admin.username}>{children}</AdminShell>;
}
