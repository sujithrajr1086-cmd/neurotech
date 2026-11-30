import { z } from "zod";
import { programs } from "../../content";
import { notifyEnrolment } from "../../enrolment-notifications";
import { requireStudent, portalResponse, portalFailure, PortalError, readPortalBody, limitPortalWrites } from "../../portal-server";

export const dynamic = "force-dynamic";
const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("review"), id: z.string().uuid(), status: z.enum(["approved", "declined"]) }),
  z.object({ action: z.literal("resource"), program: z.string().refine(v => programs.some(p => p.slug === v)), title: z.string().trim().min(3).max(120), kind: z.enum(["material", "session"]), url: z.string().url().max(2000).refine(v => { const u = new URL(v); return u.protocol === "https:" && !u.username && !u.password; }) }),
  z.object({ action: z.literal("hide-resource"), id: z.string().uuid() }),
  z.object({ action: z.literal("revoke"), id: z.string().uuid() }),
]);
export async function GET(request: Request) {
  try {
    const { db } = await requireStudent(request, true);
    const status = new URL(request.url).searchParams.get("status") || "pending";
    if (!["pending", "approved", "declined", "withdrawn", "revoked"].includes(status)) throw new PortalError(400, "Invalid status.");
    const page = Math.max(0, Math.min(10000, Number(new URL(request.url).searchParams.get("page")) || 0));
    const [enrolments, resources] = await Promise.all([
      db.prepare("SELECT e.id, e.program, e.status, e.message, e.created_at, u.name, u.email, p.phone, p.college FROM student_enrolment e JOIN auth_user u ON u.id=e.user_id LEFT JOIN student_profile p ON p.user_id=u.id WHERE e.status = ? ORDER BY e.created_at DESC LIMIT 51 OFFSET ?").bind(status, Math.floor(page) * 50).all(),
      db.prepare("SELECT id, program, title, kind, url FROM learning_resource WHERE published=1 ORDER BY created_at DESC LIMIT 500").all(),
    ]);
    return portalResponse({ enrolments: enrolments.results.slice(0, 50), hasMore: enrolments.results.length > 50, resources: resources.results });
  } catch (error) { return portalFailure(error); }
}
export async function POST(request: Request) {
  try {
    const { db, user } = await requireStudent(request, true);
    const parsed = input.safeParse(await readPortalBody(request));
    if (!parsed.success) throw new PortalError(400, "Check the form. Resource links must start with https://.");
    await limitPortalWrites(db, user.id, 120);
    const data = parsed.data;
    if (data.action === "review") {
      const result = await db.prepare("UPDATE student_enrolment SET status=?, updated_at=? WHERE id=? AND status='pending'").bind(data.status, Date.now(), data.id).run();
      if (!result.meta.changes) throw new PortalError(409, "This request has already changed. Refresh before reviewing it.");
      await notifyEnrolment(db, data.id);
    } else if (data.action === "revoke") {
      const result = await db.prepare("UPDATE student_enrolment SET status='revoked', updated_at=? WHERE id=? AND status='approved'").bind(Date.now(), data.id).run();
      if (!result.meta.changes) throw new PortalError(409, "This enrolment is no longer approved. Refresh and try again.");
      await notifyEnrolment(db, data.id);
    } else if (data.action === "hide-resource") {
      await db.prepare("UPDATE learning_resource SET published=0 WHERE id=?").bind(data.id).run();
    } else {
      await db.prepare("INSERT INTO learning_resource (id, program, title, kind, url, published, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)").bind(crypto.randomUUID(), data.program, data.title, data.kind, data.url, Date.now()).run();
    }
    return portalResponse({ saved: true });
  } catch (error) { return portalFailure(error); }
}
