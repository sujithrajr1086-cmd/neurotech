import { z } from "zod";
import { requireStudent, portalResponse, portalFailure, PortalError, readPortalBody, limitPortalWrites } from "../../../portal-server";

export const dynamic = "force-dynamic";
const update = z.discriminatedUnion("action", [
  z.object({ action: z.literal("enquiry"), id: z.string().uuid(), revision: z.number().int().nonnegative(), status: z.enum(["new", "contacted", "resolved"]), notes: z.string().trim().max(2000) }),
]);

export async function GET(request: Request) {
  try {
    const { db } = await requireStudent(request, true);
    const params = new URL(request.url).searchParams;
    const page = z.coerce.number().int().min(0).max(10000).safeParse(params.get("page") || "0");
    if (!page.success) throw new PortalError(400, "Invalid page.");
    const status = params.get("status") || "new";
    if (!["new", "contacted", "resolved"].includes(status)) throw new PortalError(400, "Invalid status.");
    const result = await db.prepare("SELECT id, kind, name, email, phone, program, payload, created_at, follow_up_status, staff_notes, revision FROM enquiries WHERE follow_up_status=? ORDER BY created_at DESC, id DESC LIMIT 26 OFFSET ?").bind(status, page.data * 25).all();
    const items = result.results.slice(0,25).map(row => {
      let details: Record<string, unknown> = {};
      try { details = JSON.parse(String(row.payload)); } catch { /* Keep legacy enquiry visible. */ }
      const { payload: _payload, ...fields } = row;
      return { ...fields, message: details.message || "", institution: details.institution || "", designation: details.designation || "", department: details.department || "", studentCount: details.studentCount || "", mode: details.mode || "" };
    });
    return portalResponse({ items, hasMore: result.results.length > 25 });
  } catch (error) { return portalFailure(error); }
}

export async function POST(request: Request) {
  try {
    const { db, user } = await requireStudent(request, true);
    const parsed = update.safeParse(await readPortalBody(request));
    if (!parsed.success) throw new PortalError(400, "Check the status and notes (maximum 2,000 characters).");
    await limitPortalWrites(db, user.id, 120);
    const data = parsed.data;
    const result = await db.prepare("UPDATE enquiries SET follow_up_status=?, staff_notes=?, revision=revision+1, updated_at=?, updated_by=? WHERE id=? AND revision=?")
      .bind(data.status, data.notes, Date.now(), user.id, data.id, data.revision).run();
    if (!result.meta.changes) throw new PortalError(409, "This enquiry changed since you opened it. Refresh before saving.");
    return portalResponse({ saved: true });
  } catch (error) { return portalFailure(error); }
}
