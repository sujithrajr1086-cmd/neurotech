import { authSettings, getStudentAuth, isPortalAdmin } from "./student-auth";

export class PortalError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function portalResponse(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff", "Vary": "Cookie" } });
}
export function portalFailure(error: unknown) {
  if (error instanceof PortalError) return portalResponse({ error: error.message }, error.status);
  return portalResponse({ error: "The student portal is temporarily unavailable. Please try again later." }, 503);
}
export async function requireStudent(request: Request, admin = false) {
  const config = authSettings();
  // Next may reconstruct request.url with an internal loopback hostname.
  // Check the external Host, then require an exact Origin on every mutation.
  const validAddress = process.env.NEUROTECH_RUNTIME === "supabase"
    ? (request.headers.get("host") || new URL(request.url).host) === new URL(config.origin).host
    : new URL(request.url).origin === config.origin;
  if (!validAddress) throw new PortalError(403, "Please use the configured website address.");
  if (request.method !== "GET" && request.headers.get("origin") !== config.origin) throw new PortalError(403, "This request is not allowed.");
  const session = await getStudentAuth().api.getSession({ headers: request.headers });
  if (!session?.user || !session.user.emailVerified) throw new PortalError(401, "Please sign in with a verified account.");
  const isAdmin = isPortalAdmin(session.user.email);
  if (admin && !isAdmin) throw new PortalError(403, "Staff access is required.");
  return { db: config.DB, user: session.user, isAdmin };
}
export async function readPortalBody(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new PortalError(415, "JSON is required.");
  const raw = await request.text();
  if (raw.length > 8192) throw new PortalError(413, "Your request is too long.");
  try { return JSON.parse(raw); } catch { throw new PortalError(400, "Please check your form and try again."); }
}
export async function limitPortalWrites(db: D1Database, userId: string, max = 30) {
  const now = Date.now();
  const key = `portal:${userId}:${Math.floor(now / 3600000)}`;
  const result = await db.prepare("INSERT INTO enquiry_rate_limits (key, count, expires_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count")
    .bind(key, now + 7200000).first<{ count: number }>();
  if (result && result.count > max) throw new PortalError(429, "Too many changes in a short time. Please try again later.");
}
