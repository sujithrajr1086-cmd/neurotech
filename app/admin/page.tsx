import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getStudentAuth, isPortalAdmin } from "../student-auth";
import AdminDashboard from "../admin-dashboard";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Enrolment management | NeuroTech Solutions", robots: { index: false, follow: false } };
export default async function Page() {
  let email = "";
  try { const session = await getStudentAuth().api.getSession({ headers: await headers() }); if (session?.user.emailVerified) email = session.user.email; } catch { /* Sign-in handles configuration errors. */ }
  if (!email) redirect("/login");
  if (!isPortalAdmin(email)) redirect("/dashboard");
  return <AdminDashboard />;
}
