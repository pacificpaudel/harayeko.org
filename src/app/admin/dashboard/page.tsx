import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import AdminDashboard from "./AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const ok = await isAdminAuthenticated();
  if (!ok) redirect("/admin/login");
  return <AdminDashboard />;
}
