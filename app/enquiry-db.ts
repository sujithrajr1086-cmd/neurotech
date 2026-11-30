import { env } from "../server/bindings";
type Bindings = {
  DB?: D1Database;
  RESEND_API_KEY?: string;
  ENQUIRY_EMAIL_FROM?: string;
  NOTIFICATION_STAFF_EMAIL?: string;
};
export function getEnquiryDb() {
  const db = (env as unknown as Bindings).DB;
  if (!db) throw Error("Enquiry database unavailable");
  return db;
}
export function getNotificationConfig() {
  const bindings = env as unknown as Bindings;
  return {
    apiKey: bindings.RESEND_API_KEY,
    from: bindings.ENQUIRY_EMAIL_FROM,
    to: bindings.NOTIFICATION_STAFF_EMAIL,
  };
}
