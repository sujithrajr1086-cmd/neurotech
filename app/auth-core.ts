import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "../db/schema";

export type AuthMail = { to: string; subject: string; text: string };
export function createStudentAuth(db: D1Database, baseURL: string, secret: string, sendMail: (mail: AuthMail) => Promise<void>) {
  return betterAuth({
    appName: "NeuroTech Solutions",
    baseURL,
    secret,
    trustedOrigins: [baseURL],
    database: drizzleAdapter(drizzle(db), { provider: "sqlite", schema, transaction: false }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      requireEmailVerification: true,
      autoSignIn: false,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 1800,
      sendResetPassword: async ({ user, url }) => {
        await sendMail({ to: user.email, subject: "Reset your NeuroTech password", text: `Use this link to reset your password. It expires in 30 minutes.\n\n${url}\n\nIf you did not request this, you can ignore this email.` });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: false,
      autoSignInAfterVerification: false,
      expiresIn: 3600,
      sendVerificationEmail: async ({ user, url }) => {
        await sendMail({ to: user.email, subject: "Verify your NeuroTech email", text: `Verify your email address to activate your student account. This link expires in one hour.\n\n${url}\n\nIf you did not create this account, ignore this email.` });
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24, cookieCache: { enabled: false } },
    account: { accountLinking: { enabled: false } },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 3 },
        "/request-password-reset": { window: 300, max: 3 },
        "/send-verification-email": { window: 300, max: 3 },
      },
    },
    advanced: {
      cookiePrefix: "neurotech",
      useSecureCookies: baseURL.startsWith("https://"),
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/" },
      ipAddress: { ipAddressHeaders: [process.env.VERCEL === "1" ? "x-vercel-forwarded-for" : "cf-connecting-ip"] },
    },
    logger: { level: "error" },
  });
}
