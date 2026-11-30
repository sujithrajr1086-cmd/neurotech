import { z } from "zod";
import { programs } from "../../content";
import { notifyEnrolment } from "../../enrolment-notifications";
import { requireStudent, portalResponse, portalFailure, PortalError, readPortalBody, limitPortalWrites } from "../../portal-server";

export const dynamic = "force-dynamic";
const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("profile"), phone: z.string().trim().max(20).refine(v => !v || (/^[+0-9 ()-]+$/.test(v) && v.replace(/\D/g, "").length >= 10)), college: z.string().trim().max(160) }),
  z.object({ action: z.literal("request"), program: z.string().refine(v => programs.some(p => p.slug === v)), message: z.string().trim().max(1000).default("") }),
  z.object({ action: z.literal("withdraw"), id: z.string().uuid() }),
]);
export async function GET(request: Request) {
  try {
    const { db, user, isAdmin } = await requireStudent(request);
    const [profile, enrolments, resources] = await Promise.all([
      db.prepare("SELECT phone, college FROM student_profile WHERE user_id = ?").bind(user.id).first(),
      db.prepare("SELECT id, program, status, message, created_at, updated_at FROM student_enrolment WHERE user_id = ? ORDER BY updated_at DESC").bind(user.id).all(),
      db.prepare("SELECT r.id, r.program, r.title, r.kind, r.url FROM learning_resource r WHERE r.published = 1 AND EXISTS (SELECT 1 FROM student_enrolment e WHERE e.user_id = ? AND e.program = r.program AND e.status = 'approved') ORDER BY r.created_at DESC").bind(user.id).all(),
    ]);
    return portalResponse({ user: { name: user.name, email: user.email }, isAdmin, profile: profile || { phone: "", college: "" }, enrolments: enrolments.results, resources: resources.results });
  } catch (error) { return portalFailure(error); }
}
export async function POST(request: Request) {
  try {
    const { db, user } = await requireStudent(request);
    const result = input.safeParse(await readPortalBody(request));
    if (!result.success) throw new PortalError(400, "Please check the information in your form.");
    await limitPortalWrites(db, user.id);
    const data = result.data;
    if (data.action === "profile") {
      await db.prepare("INSERT INTO student_profile (user_id, phone, college, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET phone=excluded.phone, college=excluded.college, updated_at=excluded.updated_at")
        .bind(user.id, data.phone, data.college, Date.now()).run();
      return portalResponse({ saved: true });
    }
    if (data.action === "withdraw") {
      const change = await db.prepare("UPDATE student_enrolment SET status = 'withdrawn', updated_at = ? WHERE id = ? AND user_id = ? AND status = 'pending'").bind(Date.now(), data.id, user.id).run();
      if (!change.meta.changes) throw new PortalError(409, "This pending request could not be withdrawn. Refresh and try again.");
      return portalResponse({ saved: true });
    }
    const now = Date.now();
    await db.prepare("INSERT INTO student_enrolment (id, user_id, program, status, message, created_at, updated_at) VALUES (?, ?, ?, 'pending', ?, ?, ?) ON CONFLICT(user_id, program) DO UPDATE SET status='pending', message=excluded.message, created_at=excluded.created_at, updated_at=excluded.updated_at WHERE student_enrolment.status IN ('withdrawn', 'declined')")
      .bind(crypto.randomUUID(), user.id, data.program, data.message, now, now).run();
    const enrolment = await db.prepare("SELECT id FROM student_enrolment WHERE user_id=? AND program=?").bind(user.id, data.program).first<{ id: string }>();
    if (enrolment) await notifyEnrolment(db, enrolment.id);
    return portalResponse({ saved: true });
  } catch (error) { return portalFailure(error); }
}
