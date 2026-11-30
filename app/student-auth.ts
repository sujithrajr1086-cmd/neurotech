import { env } from "../server/bindings";
import { createStudentAuth, type AuthMail } from "./auth-core";

type AuthEnvironment = {
  DB?: D1Database;
  BETTER_AUTH_URL?: string;
  BETTER_AUTH_SECRET?: string;
  RESEND_API_KEY?: string;
  AUTH_EMAIL_FROM?: string;
  AUTH_EMAIL_MODE?: string;
  PORTAL_ADMIN_EMAILS?: string;
  NOTIFICATION_STAFF_EMAIL?: string;
};
export class AuthConfigurationError extends Error {}
export function authEnvironment() { return env as unknown as AuthEnvironment; }
export function authSettings() {
  const config = authEnvironment();
  if (!config.DB || !config.BETTER_AUTH_URL || !config.BETTER_AUTH_SECRET || config.BETTER_AUTH_SECRET.length < 32) {
    throw new AuthConfigurationError("Student account setup is incomplete.");
  }
  const url = new URL(config.BETTER_AUTH_URL);
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.pathname !== "/" || url.search || url.hash || url.username || url.password || (!loopback && url.protocol !== "https:")) {
    throw new AuthConfigurationError("Invalid authentication origin.");
  }
  const localMail = config.AUTH_EMAIL_MODE === "local" && loopback;
  if (config.AUTH_EMAIL_MODE === "local" && !loopback) throw new AuthConfigurationError("Local mail cannot be used on a public site.");
  return { ...config, DB: config.DB, secret: config.BETTER_AUTH_SECRET, origin: url.origin, localMail, emailReady: false };
}
export function isPortalAdmin(email: string) {
  return (authEnvironment().PORTAL_ADMIN_EMAILS || "").split(",").map(value => value.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());
}
export function getStudentAuth() {
  const config = authSettings();
  const sendMail = async (_mail: AuthMail) => { throw new AuthConfigurationError("Email features are disabled."); };
  return createStudentAuth(config.DB, config.origin, config.secret, sendMail);
}
