import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getStudentAuth } from "../student-auth";
import StudentDashboard from "../student-dashboard";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Student dashboard | NeuroTech Solutions", robots: { index: false, follow: false } };
export default async function Page() {
  let verified = false;
  try { verified = !!(await getStudentAuth().api.getSession({ headers: await headers() }))?.user.emailVerified; } catch { /* Redirect to the account service status. */ }
  if (!verified) redirect("/login");
  return <StudentDashboard />;
}
