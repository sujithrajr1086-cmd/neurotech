import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import LoginPage from "../login-page";
import { authSettings, getStudentAuth } from "../student-auth";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Student sign in | NeuroTech Solutions", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default async function Page({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const mode = (await searchParams).mode;
  let available = false, signedIn = false;
  try {
    const config = authSettings();
    available = true;
    signedIn = !!(await getStudentAuth().api.getSession({ headers: await headers() }))?.user.emailVerified;
  } catch { available = false; }
  if (signedIn && mode !== "reset") redirect("/dashboard");
  return <LoginPage available={available} />;
}
