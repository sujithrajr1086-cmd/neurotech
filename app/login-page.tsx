"use client";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, BookOpen, Quote, ShieldCheck } from "lucide-react";
import { portalFetch } from "./portal-client";

export default function LoginPage({ available = true }: { available?: boolean }) {
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true); setError("");
    try {
      await portalFetch("/api/auth/sign-in/email", { email, password: String(fields.get("password") || ""), rememberMe: fields.get("remember") === "on" });
      form.reset(); window.location.assign("/dashboard");
    } catch (err) { setError(err instanceof Error ? err.message : "Please try again."); }
    finally { setBusy(false); }
  }
  return <main className="login-page" id="main">
    <a className="login-back" href="/"><ArrowLeft size={16} /> Back to NeuroTech</a>
    <div className="login-layout">
      <section className="login-story" aria-label="Learning inspiration">
        <a href="/" className="wordmark" aria-label="NeuroTech Solutions home"><span>NEURO<span>TECH</span></span><small>S O L U T I O N S</small></a>
        <div className="login-quotation"><Quote size={36} strokeWidth={1} aria-hidden="true" /><blockquote>Every skill starts<br />with a question.<br /><span>Keep asking.</span></blockquote><p>Bring your curiosity. Make room for practice.<br />Build something you’re proud of.</p></div>
        <div className="login-story-foot"><BookOpen size={19} /><span>Your programmes. Your learning. One place.</span></div>
      </section>
      <section className="login-panel" aria-labelledby="login-title">
        <span className="eyebrow">YOUR NEXT CHAPTER</span>
        <h1 id="login-title">Start learning with NeuroTech.</h1>
        <p className="login-intro">Sign in to manage your enrolment requests and access learning resources shared by your team.</p>
        {!available && <p className="portal-alert" role="alert">Student account services are unavailable. Please <a href="/contact">contact the team</a> for help.</p>}
        <form method="post" onSubmit={submit} aria-busy={busy}>
          <fieldset disabled={busy || !available} className="portal-fieldset">
            <label htmlFor="login-email">Email address</label><input id="login-email" name="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} spellCheck={false} autoCapitalize="none" placeholder="you@example.com" />
            <div className="login-password-label"><label htmlFor="login-password">Password</label></div>
            <div className="login-password"><input id="login-password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" required maxLength={128} placeholder="Your password" /><button type="button" aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} onClick={() => setVisible(v => !v)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
            <label className="login-consent"><input type="checkbox" name="remember" /> <span>Keep me signed in on this device</span></label>
            <button className="button login-submit" type="submit">{busy ? "Please wait…" : "Sign in"}<ArrowRight size={18} /></button>
          </fieldset>
        </form>
        <div role="alert" aria-live="assertive">{error && <p className="portal-alert">{error}</p>}</div>
        <p className="login-register">Need help accessing your account? <a href="/contact">Contact the team</a></p>
        <p className="portal-security-note"><ShieldCheck size={16} /> Your account is protected with secure sessions.</p>
        <nav className="login-legal" aria-label="Legal"><a href="/privacy">Privacy policy</a><span aria-hidden="true">·</span><a href="/terms">Terms of use</a></nav>
      </section>
    </div>
  </main>;
}
