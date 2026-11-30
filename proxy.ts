import { NextResponse, type NextRequest } from "next/server";
import { supabaseForRequest } from "./server/supabase-auth";

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (["/login", "/dashboard", "/admin"].some(route => path === route || path.startsWith(route + "/"))) return NextResponse.redirect(new URL("/", request.url));
  if (["/api/auth", "/api/portal", "/api/admin"].some(route => path === route || path.startsWith(route + "/"))) return new NextResponse("This feature is unavailable.", { status: 410 });
  let response = NextResponse.next({ request });
  if (process.env.NEUROTECH_RUNTIME !== "supabase") return response;
  try {
    const client = supabaseForRequest(request.headers, values => {
      for (const c of values) request.cookies.set(c.name, c.value);
      response = NextResponse.next({ request });
      for (const c of values) response.cookies.set(c.name, c.value, c.options);
    });
    await client.auth.getUser();
  } catch { /* Protected routes still fail closed when configuration is missing. */ }
  response.headers.set("Cache-Control", "no-store, private");
  return response;
}
export const config = { matcher: ["/login", "/dashboard/:path*", "/admin/:path*", "/api/portal/:path*", "/api/admin/:path*"] };
