import { getEnquiryDb, getNotificationConfig } from "../../enquiry-db";
import { z } from "zod/v3";
const text = z.string().trim().min(1).max(160);
const schema = z
  .object({
    kind: z.enum(["student", "college"]),
    name: text,
    phone: z
      .string()
      .trim()
      .regex(/^[+0-9 ()-]{10,20}$/)
      .refine((v) => v.replace(/\D/g, "").length >= 10),
    email: z.string().trim().email().max(254),
    program: z.enum([
      "python",
      "java",
      "data-analytics",
      "ai-ml",
      "aptitude",
      "projects",
      "guidance",
    ]),
    message: z.string().trim().max(2000).optional().default(""),
    consent: z.literal("yes"),
    institution: text.optional(),
    designation: text.optional(),
    department: text.optional(),
    studentCount: z.coerce.number().int().min(1).max(100000).optional(),
    mode: z.enum(["Online / Google Meet", "Discuss with the team"]).optional(),
    website: z.string().max(300).optional(),
    idempotencyKey: z.string().uuid(),
    startedAt: z.number(),
  })
  .superRefine((v, c) => {
    if (v.kind === "college")
      for (const key of [
        "institution",
        "designation",
        "department",
        "studentCount",
        "mode",
      ] as const)
        if (!v[key])
          c.addIssue({
            code: "custom",
            path: [key],
            message: "Please complete the institution details.",
          });
  });
const reply = (body: object, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
const idempotencyConflict = () =>
  reply(
    {
      error:
        "This enquiry was already submitted with different details. Please submit a new enquiry.",
    },
    409,
  );
async function hash(value: string) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  )
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("");
}
export async function POST(req: Request) {
  if (req.headers.get("origin") !== (process.env.NEUROTECH_RUNTIME === "supabase" ? process.env.APP_URL : new URL(req.url).origin))
    return reply({ error: "Please submit the form from this website." }, 403);
  if (!req.headers.get("content-type")?.includes("application/json"))
    return reply({ error: "Unsupported form format." }, 415);
  if (Number(req.headers.get("content-length")) > 16000)
    return reply({ error: "Your enquiry is too long." }, 413);
  let raw;
  try {
    const body = await req.text();
    if (body.length > 16000)
      return reply({ error: "Your enquiry is too long." }, 413);
    raw = JSON.parse(body);
  } catch {
    return reply({ error: "Please check your enquiry and try again." }, 400);
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success)
    return reply(
      {
        error:
          "Please check your name, phone, email, program, consent, and all required institution fields.",
      },
      400,
    );
  const v = parsed.data;
  if (v.website)
    return reply(
      { error: "Unable to accept this enquiry. Please call 6385909630." },
      400,
    );
  if (Date.now() - v.startedAt < 1500 || v.startedAt > Date.now())
    return reply(
      { error: "Please take a moment to check the form, then try again." },
      429,
    );
  const payload = {
    kind: v.kind,
    name: v.name,
    phone: v.phone,
    email: v.email,
    program: v.program,
    message: v.message,
    institution: v.institution,
    designation: v.designation,
    department: v.department,
    studentCount: v.studentCount,
    mode: v.mode,
    consent: true,
  };
  const payloadJson = JSON.stringify(payload);
  try {
    const db = getEnquiryDb();
    const existing = await db
      .prepare("SELECT id, payload FROM enquiries WHERE id = ?")
      .bind(v.idempotencyKey)
      .first<{ id: string; payload: string }>();
    if (existing)
      return existing.payload === payloadJson
        ? reply({ saved: true })
        : idempotencyConflict();
    const now = Date.now();
    const bucket = Math.floor(now / 3600000);
    const ip = req.headers.get((process.env.NETLIFY === "true" || !!process.env.SITE_ID) ? "x-nf-client-connection-ip" : process.env.VERCEL === "1" ? "x-vercel-forwarded-for" : "CF-Connecting-IP") || "unknown-client";
    const rateKey = await hash(ip + ":" + bucket);
    const rate = await db
      .prepare(
        "INSERT INTO enquiry_rate_limits (key, count, expires_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",
      )
      .bind(rateKey, now + 7200000)
      .first<{ count: number }>();
    if (rate && rate.count > 5)
      return reply(
        {
          error:
            "Too many enquiries in a short time. Please call 6385909630 or try again later.",
        },
        429,
      );
    const fingerprint = await hash(
      payloadJson + ":" + Math.floor(now / 86400000),
    );
    const result = await db
      .prepare(
        "INSERT OR IGNORE INTO enquiries (id, kind, name, phone, email, program, payload, fingerprint, created_at, notification_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .bind(
        v.idempotencyKey,
        v.kind,
        v.name,
        v.phone,
        v.email,
        v.program,
        payloadJson,
        fingerprint,
        now,
        "not_configured",
      )
      .run();
    if (!result.meta.changes) {
      // Another request can insert this ID after the initial lookup.
      const concurrent = await db
        .prepare("SELECT id, payload FROM enquiries WHERE id = ?")
        .bind(v.idempotencyKey)
        .first<{ id: string; payload: string }>();
      if (concurrent && concurrent.payload !== payloadJson)
        return idempotencyConflict();
    }
    await db
      .prepare("DELETE FROM enquiry_rate_limits WHERE expires_at < ?")
      .bind(now)
      .run();
    if (result.meta.changes) {
      const config = getNotificationConfig();
      if (config.apiKey && config.from && config.to) {
        let status = "failed";
        try {
          const programNames: Record<string, string> = {
            python: "Python Programming",
            java: "Java Programming",
            "data-analytics": "Data Analytics",
            "ai-ml": "Artificial Intelligence & Machine Learning",
            aptitude: "Aptitude & Career Preparation",
            projects: "Project Mentorship",
            guidance: "Career Guidance",
          };
          const details = [
            "A new enquiry was submitted on NeuroTech Solutions.",
            "",
            `Enquiry type: ${v.kind === "college" ? "College" : "Student"}`,
            `Name: ${v.name}`,
            `Email: ${v.email}`,
            `Phone: ${v.phone}`,
            `Programme: ${programNames[v.program] || v.program}`,
            ...(v.kind === "college"
              ? [
                  `Institution: ${v.institution}`,
                  `Designation: ${v.designation}`,
                  `Department: ${v.department}`,
                  `Student count: ${v.studentCount}`,
                  `Preferred mode: ${v.mode}`,
                ]
              : []),
            ...(v.message ? ["", "Message:", v.message] : []),
          ].join("\n");
          const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + config.apiKey,
              "Idempotency-Key": v.idempotencyKey,
            },
            body: JSON.stringify({
              from: config.from,
              to: [config.to],
              subject: `New ${v.kind} enquiry — NeuroTech Solutions`,
              text: details,
            }),
            signal: AbortSignal.timeout(7000),
          });
          status = response.ok ? "sent" : "failed";
        } catch {
          status = "failed";
        }
        try {
          await db
            .prepare("UPDATE enquiries SET notification_status = ? WHERE id = ?")
            .bind(status, v.idempotencyKey)
            .run();
        } catch {
          console.error("Enquiry notification status could not be recorded");
        }
      }
    }
    return reply({ saved: true }, 201);
  } catch {
    console.error("Enquiry storage operation failed");
    return reply(
      {
        error:
          "Your enquiry could not be saved. Your entries are still here. Please try again or call 6385909630.",
      },
      503,
    );
  }
}
