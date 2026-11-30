import { authSettings, getStudentAuth } from "../../../student-auth";

export const dynamic = "force-dynamic";
async function handle(request: Request) {
  try {
    const config = authSettings();
    const validAddress = process.env.NEUROTECH_RUNTIME === "supabase"
      ? (request.headers.get("host") || new URL(request.url).host) === new URL(config.origin).host
      : new URL(request.url).origin === config.origin;
    if (!validAddress) return Response.json({ message: "Please use the configured website address." }, { status: 403 });
    if (request.method === "POST" && request.headers.get("origin") !== config.origin) return Response.json({ message: "This request is not allowed." }, { status: 403 });
    if (request.method === "POST" && !request.headers.get("content-type")?.includes("application/json")) return Response.json({ message: "JSON is required." }, { status: 415 });
    if (request.method === "POST") {
      const body = await request.clone().text();
      if (body.length > 16384) return Response.json({ message: "Request too large." }, { status: 413 });
    }
    const path = new URL(request.url).pathname;
    if (/\/(sign-up\/email|request-password-reset|send-verification-email|reset-password)$/.test(path)) {
      return Response.json({ message: "Account creation and email recovery are unavailable. Contact NeuroTech for account assistance." }, { status: 410 });
    }
    const response = await getStudentAuth().handler(request);
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("X-Content-Type-Options", "nosniff");
    return response;
  } catch {
    return Response.json({ message: "Account services are temporarily unavailable. Please try again later." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
export const GET = handle;
export const POST = handle;
