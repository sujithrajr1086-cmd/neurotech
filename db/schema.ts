// Intentionally empty by default.
// Add Drizzle tables here when the site actually needs a database.
// See examples/d1/db/schema.ts for an opt-in example.
import {
  sqliteTable,
  text,
  integer,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
export const enquiries = sqliteTable(
  "enquiries",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email").notNull(),
    program: text("program").notNull(),
    payload: text("payload").notNull(),
    fingerprint: text("fingerprint").notNull(),
    createdAt: integer("created_at").notNull(),
    notificationStatus: text("notification_status").notNull(),
    followUpStatus: text("follow_up_status").notNull().default("new"),
    staffNotes: text("staff_notes").notNull().default(""),
    revision: integer("revision").notNull().default(0),
    updatedBy: text("updated_by"),
    updatedAt: integer("updated_at"),
  },
  (t) => [uniqueIndex("enquiries_fingerprint_unique").on(t.fingerprint)],
);
export const rateLimits = sqliteTable("enquiry_rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  expiresAt: integer("expires_at").notNull(),
});

// Better Auth owns credentials, verification, and session lifecycle.
export const user = sqliteTable("auth_user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});
export const session = sqliteTable("auth_session", {
  id: text("id").primaryKey(),
  token: text("token").notNull().unique(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
});
export const account = sqliteTable("auth_account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp_ms" }),
  refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp_ms" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
}, t => [uniqueIndex("auth_account_provider_unique").on(t.providerId, t.accountId)]);
export const verification = sqliteTable("auth_verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});
export const rateLimit = sqliteTable("auth_rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: integer("last_request").notNull(),
});
export const studentProfile = sqliteTable("student_profile", {
  userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  phone: text("phone").notNull().default(""),
  college: text("college").notNull().default(""),
  updatedAt: integer("updated_at").notNull(),
});
export const enrolment = sqliteTable("student_enrolment", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  program: text("program").notNull(),
  status: text("status").notNull().default("pending"),
  message: text("message").notNull().default(""),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
}, t => [uniqueIndex("student_program_unique").on(t.userId, t.program)]);
export const learningResource = sqliteTable("learning_resource", {
  id: text("id").primaryKey(),
  program: text("program").notNull(),
  title: text("title").notNull(),
  kind: text("kind").notNull(),
  url: text("url").notNull(),
  published: integer("published", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull(),
});
// Local-only delivery capture. Never exposed by an HTTP endpoint.
export const localAuthMail = sqliteTable("local_auth_mail", {
  id: text("id").primaryKey(),
  recipient: text("recipient").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  createdAt: integer("created_at").notNull(),
});

// Created atomically by enrolment triggers; delivery failure never loses an event.
export const enrolmentMail = sqliteTable("enrolment_mail", {
  id: text("id").primaryKey(),
  enrolmentId: text("enrolment_id").notNull(),
  program: text("program").notNull(),
  event: text("event").notNull(),
  studentName: text("student_name").notNull(),
  studentEmail: text("student_email").notNull(),
  payload: text("payload"),
  status: text("status").notNull().default("pending"),
  attempts: integer("attempts").notNull().default(0),
  firstAttemptAt: integer("first_attempt_at"),
  lastAttemptAt: integer("last_attempt_at"),
  createdAt: integer("created_at").notNull(),
});
