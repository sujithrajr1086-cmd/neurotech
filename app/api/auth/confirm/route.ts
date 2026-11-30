import { createClient } from "@supabase/supabase-js";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const origin = process.env.APP_URL || process.env.BETTER_AUTH_URL;
  if (process.env.NEUROTECH_RUNTIME !== "supabase" || !origin || !process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY) return new Response("Account verification is not configured.",{status:503});
  const url = new URL(request.url);
  const token = url.searchParams.get("token_hash") || "";
  let verified = false;
  if (/^[a-f0-9]{40,128}$/i.test(token)) {
    const client = createClient(process.env.SUPABASE_URL,process.env.SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
    const result = await client.auth.verifyOtp({type:"email",token_hash:token});
    verified = !result.error;
    if(result.data.session) await client.auth.signOut({scope:"local"});
  }
  return new Response(null,{status:303,headers:{Location:new URL(verified ? "/login?verified=1" : "/login?error=verification",origin).href,"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});
}
