import { createServerClient, parseCookieHeader, serializeCookieHeader, type CookieOptions } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createHash } from "node:crypto";
import { env, postgresClient } from "./supabase-db";

export class AuthConfigurationError extends Error {}
export function authEnvironment() {
  return env as unknown as { DB?: D1Database; BETTER_AUTH_URL?: string; RESEND_API_KEY?: string; AUTH_EMAIL_FROM?: string; PORTAL_ADMIN_EMAILS?: string; NOTIFICATION_STAFF_EMAIL?: string; };
}
export function authSettings() {
  const config = authEnvironment();
  const origin = new URL(process.env.APP_URL || config.BETTER_AUTH_URL || "http://127.0.0.1:3000");
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  if (!config.DB || !process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY || origin.pathname !== "/" || origin.search || origin.hash || origin.username || origin.password || (!local && origin.protocol !== "https:") || ((process.env.VERCEL === "1" || (process.env.NETLIFY === "true" || !!process.env.SITE_ID)) && local)) throw new AuthConfigurationError("Supabase configuration is incomplete.");
  return { ...config, DB: config.DB, origin: origin.origin, localMail: false, emailReady: process.env.SUPABASE_AUTH_EMAIL_READY === "true" };
}
export function isPortalAdmin(email: string) {
  return (process.env.PORTAL_ADMIN_EMAILS || "").split(",").map(v => v.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());
}
export function supabaseForRequest(headers: Headers, setCookies: (values: { name: string; value: string; options: CookieOptions }[]) => void = () => {}) {
  const config = authSettings();
  const jar = parseCookieHeader(headers.get("cookie") || "").map(v => ({ name: v.name, value: v.value || "" }));
  return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookieOptions: { httpOnly: true, secure: config.origin.startsWith("https:"), sameSite: "lax", path: "/", maxAge: 60*60*24*7 },
    cookies: { getAll: () => jar, setAll(values) {
      for (const value of values) { const old = jar.find(c => c.name === value.name); if (old) old.value = value.value; else jar.push(value); }
      const persistent = jar.find(c => c.name === "neurotech-remember")?.value === "yes";
      setCookies(values.map(c => !persistent && c.value ? { ...c, options: { ...c.options, maxAge: undefined, expires: undefined } } : c));
    } },
  });
}
async function verifiedSession(headers: Headers) {
  const client = supabaseForRequest(headers);
  const { data, error } = await client.auth.getUser();
  if (error || !data.user?.email) return null;
  const claims = await client.auth.getClaims();
  const id = claims.data?.claims.session_id;
  if (claims.error || claims.data?.claims.sub !== data.user.id || typeof id !== "string") return null;
  // Supabase access JWTs can outlive sign-out. Check the underlying session too.
  const sessions = await postgresClient().unsafe('SELECT id FROM auth.sessions WHERE id=$1::uuid AND user_id=$2::uuid', [id, data.user.id]);
  if (!sessions.length) return null;
  return { user: { id: data.user.id, email: data.user.email, name: String(data.user.user_metadata.name || "Student"), emailVerified: !!data.user.email_confirmed_at } };
}
const email = z.string().trim().email().max(254);
const password = z.string().min(12).max(128);
async function limit(request: Request, action: string) {
  const config = authSettings();
  const ip = (process.env.NETLIFY === "true" || !!process.env.SITE_ID)
    ? request.headers.get("x-nf-client-connection-ip") || "unknown"
    : process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for") || "unknown" : "local";
  const key = `supabase-auth:${action}:${createHash("sha256").update(ip).digest("hex")}:${Math.floor(Date.now()/300000)}`;
  const row = await config.DB.prepare("INSERT INTO enquiry_rate_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count").bind(key,Date.now()+600000).first<{count:number}>();
  if (row && row.count > 10) return false;
  await config.DB.prepare("DELETE FROM enquiry_rate_limits WHERE expires_at < ?").bind(Date.now()).run();
  return true;
}
async function handler(request: Request) {
  const config = authSettings();
  const responseHeaders = new Headers({ "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer", "Vary": "Cookie" });
  let persistentCookies: boolean | undefined;
  const client = supabaseForRequest(request.headers, values => {
    for (const c of values) {
      const options = persistentCookies !== undefined && c.value ? { ...c.options, maxAge: persistentCookies ? 60*60*24*7 : undefined, expires: undefined } : c.options;
      responseHeaders.append("Set-Cookie",serializeCookieHeader(c.name,c.value,options));
    }
  });
  const reply = (message: string, status = 200) => Response.json({ message }, {status,headers:responseHeaders});
  const path = new URL(request.url).pathname.replace("/api/auth/", "");
  if(request.method !== "POST") return reply("Not found.",404);
  if (!(await limit(request,path))) return reply("Too many attempts. Please wait five minutes.",429);
  let body;
  try { body=await request.json(); } catch { return reply("Please check your form.",400); }
  if (path === "sign-in/email") {
    const input=z.object({email,password:z.string().min(1).max(128),rememberMe:z.boolean().optional()}).safeParse(body);
    if(!input.success) return reply("Please check your email and password.",400);
    persistentCookies=!!input.data.rememberMe;
    responseHeaders.append("Set-Cookie",serializeCookieHeader("neurotech-remember",input.data.rememberMe ? "yes" : "no",{httpOnly:true,secure:config.origin.startsWith("https:"),sameSite:"lax",path:"/",...(input.data.rememberMe ? {maxAge:60*60*24*7} : {})}));
    const {data,error}=await client.auth.signInWithPassword(input.data);
    if(error || !data.user?.email_confirmed_at) { if(data.session) await client.auth.signOut({scope:"local"}); return reply("Sign-in failed. Check your details and verify your email first.",401); }
    return reply("Signed in.");
  }
  if(path === "sign-up/email") {
    const input=z.object({email,password,name:z.string().trim().min(2).max(100)}).safeParse(body);
    if(!input.success) return reply("Check your details. Passwords need 12–128 characters.",400);
    const {error}=await client.auth.signUp({email:input.data.email,password:input.data.password,options:{data:{name:input.data.name},emailRedirectTo:config.origin+"/login"}});
    if(error) return reply("Account creation could not be completed. Please try again later.",400);
    return reply("Check your email to verify your account.");
  }
  if(path === "send-verification-email" || path === "request-password-reset") {
    const input=z.object({email}).safeParse(body);
    if(!input.success) return reply("Please enter a valid email.",400);
    const {error}= path === "send-verification-email"
      ? await client.auth.resend({type:"signup",email:input.data.email,options:{emailRedirectTo:config.origin+"/login"}})
      : await client.auth.resetPasswordForEmail(input.data.email,{redirectTo:config.origin+"/login?mode=reset"});
    if(error && error.status && error.status >= 500) return reply("Email delivery is temporarily unavailable.",503);
    return reply("If the account is eligible, an email will be sent.");
  }
  if(path === "reset-password") {
    const input=z.object({token:z.string().regex(/^[a-f0-9]{40,128}$/i),newPassword:password}).safeParse(body);
    if(!input.success) return reply("Open a valid recovery link and use at least 12 characters.",400);
    // Use an isolated client: the recovery session never reaches browser storage.
    const recovery=createClient(process.env.SUPABASE_URL!,process.env.SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}});
    const verified=await recovery.auth.verifyOtp({type:"recovery",token_hash:input.data.token});
    if(verified.error || !verified.data.user) return reply("That recovery link is invalid or expired.",400);
    const changed=await recovery.auth.updateUser({password:input.data.newPassword});
    const signedOut=await recovery.auth.signOut({scope:"global"});
    if(changed.error || signedOut.error) return reply("The password update could not be completed. Request a new recovery link.",400);
    await client.auth.signOut({scope:"local"});
    return reply("Password updated. Please sign in.");
  }
  if(path === "sign-out") {
    const {error}=await client.auth.signOut({scope:"local"});
    return error ? reply("Could not sign out. Please try again.",503) : reply("Signed out.");
  }
  if(path === "change-password") {
    const user=await verifiedSession(request.headers);
    if(!user?.user.emailVerified) return reply("Please sign in.",401);
    const input=z.object({currentPassword:z.string().min(1).max(128),newPassword:password}).safeParse(body);
    if(!input.success) return reply("Check your passwords.",400);
    const check=createClient(process.env.SUPABASE_URL!,process.env.SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}});
    const signed=await check.auth.signInWithPassword({email:user.user.email,password:input.data.currentPassword});
    if(signed.error) return reply("Your current password is incorrect.",400);
    const result=await client.auth.updateUser({password:input.data.newPassword});
    await check.auth.signOut({scope:"local"});
    if(result.error) return reply("Could not update your password.",400);
    const revoked=await client.auth.signOut({scope:"others"});
    return revoked.error ? reply("Password changed, but other sessions could not be signed out. Please try signing out on those devices.",503) : reply("Password updated.");
  }
  return reply("Not found.",404);
}
export function getStudentAuth() { return { api: { getSession: ({headers}:{headers:Headers}) => verifiedSession(headers) }, handler }; }
