import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import AdminOverview from "@/components/admin/AdminOverview";

/**
 * The admin home: /overview. Admins land here from "/" (the root page
 * redirects admin cookies here) and from any customer page.
 */
export default async function AdminOverviewRoute() {
  if ((await cookies()).get("hm-user-role")?.value !== "admin") {
    redirect("/");
  }
  return (
    <AdminShell>
      <AdminOverview />
    </AdminShell>
  );
}
