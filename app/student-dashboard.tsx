"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, BookOpen, Clock3, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { programs } from "./content";
import { portalFetch } from "./portal-client";

type Enrollment = { id: string; program: string; status: string; message: string; created_at: number };
export type Resource = { id: string; program: string; title: string; kind: string; url: string };
type Dashboard = { user: { name: string; email: string }; isAdmin: boolean; profile: { phone: string; college: string }; enrolments: Enrollment[]; resources: Resource[] };
export function programName(slug: string) { return programs.find(p => p.slug === slug)?.name || slug; }
export function PortalFrame({ children, staff = false }: { children: React.ReactNode; staff?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    setBusy(true); setError("");
    try { await portalFetch("/api/auth/sign-out", {}); window.location.assign("/login"); }
    catch { setError("Could not sign out. Please try again."); setBusy(false); }
  }
  return <div className="portal-shell"><a className="skip" href="#main">Skip to content</a><div className="portal-topbar"><a className="wordmark" href="/"><span>NEURO<span>TECH</span></span><small>S O L U T I O N S</small></a><nav aria-label="Account navigation"><a href={staff ? "/dashboard" : "/programs"}>{staff ? "Student dashboard" : "Explore programmes"}</a><button disabled={busy} onClick={signOut}><LogOut size={16} />{busy ? "Signing out…" : "Sign out"}</button></nav></div>{error && <p className="portal-alert" role="alert">{error}</p>}<main className="portal-main" id="main">{children}</main><footer className="portal-footer"><span>NeuroTech Solutions</span><a href="/contact">Get help</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></footer></div>;
}
export default function StudentDashboard() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("learning");
  async function load() { setData(await portalFetch<Dashboard>("/api/portal")); }
  useEffect(() => { let active = true; portalFetch<Dashboard>("/api/portal").then(value => { if (active) setData(value); }).catch(err => { if (active) setError(err.message); }); return () => { active = false; }; }, []);
  async function save(body: unknown, message: string) {
    setBusy(true); setNotice(""); setError("");
    try { await portalFetch("/api/portal", body); await load(); setNotice(message); }
    catch (err) { setError(err instanceof Error ? err.message : "Please try again."); }
    finally { setBusy(false); }
  }
  const approved = data?.enrolments.filter(e => e.status === "approved") || [];
  const pending = data?.enrolments.filter(e => e.status === "pending") || [];
  return <PortalFrame><div className="portal-heading"><div><span className="eyebrow">YOUR LEARNING SPACE</span><h1>{data ? `${data.user.name.split(" ")[0]}, your next chapter starts here.` : "Your student dashboard"}</h1><p>Keep your programme requests, learning links, and profile in one place.</p></div>{data?.isAdmin && <a className="button secondary" href="/admin">Manage enrolments <ArrowUpRight size={17} /></a>}</div>
    <div role="alert">{error && <p className="portal-alert">{error} <button className="portal-inline-button" onClick={() => { setError(""); load().catch(err => setError(err.message)); }}>Retry</button></p>}</div><div role="status" aria-live="polite">{notice && <p className="portal-notice">{notice}</p>}</div>
    {!data ? <p role="status">{error ? "Your information could not be loaded." : "Loading your account…"}</p> : <>
      <div className="portal-stats"><div><BookOpen size={21}/><strong>{approved.length}</strong><span>Approved programmes</span></div><div><Clock3 size={21}/><strong>{pending.length}</strong><span>Pending requests</span></div><div><ShieldCheck size={21}/><strong>Verified</strong><span>{data.user.email}</span></div></div>
      <nav className="portal-tabs" aria-label="Dashboard sections">{[["learning", "My learning"], ["requests", "Enrolment requests"], ["profile", "My profile"]].map(([value, label]) => <button key={value} aria-pressed={tab === value} onClick={() => setTab(value)}>{label}</button>)}</nav>
      {tab === "learning" && <section aria-label="My learning"><div className="portal-section-title"><h2>Your programmes</h2><a href="#request" onClick={() => setTab("requests")}>Request a programme <ArrowUpRight size={16}/></a></div>{!approved.length ? <div className="portal-empty"><BookOpen size={32}/><h3>Make room for your next skill.</h3><p>You haven’t joined a programme yet. Send an enrolment request and the team will discuss the schedule, fees, and next steps with you.</p><button className="button" onClick={() => setTab("requests")}>Explore your options <ArrowUpRight size={17}/></button></div> : <div className="portal-course-grid">{approved.map(enrolment => <article className="portal-card" key={enrolment.id}><span className="portal-badge approved">Approved</span><h3>{programName(enrolment.program)}</h3><p>Your learning resources and session links appear below when the team shares them.</p>{data.resources.filter(r => r.program === enrolment.program).length ? <ul className="portal-resources">{data.resources.filter(r => r.program === enrolment.program).map(r => <li key={r.id}><a href={r.url} target="_blank" rel="noopener noreferrer"><span><small>{r.kind === "session" ? "LIVE SESSION" : "LEARNING MATERIAL"}</small>{r.title}</span><ArrowUpRight size={18}/></a></li>)}</ul> : <p className="portal-empty-inline">No resources shared yet. Your team will confirm the learning schedule.</p>}</article>)}</div>}</section>}
      {tab === "requests" && <div className="portal-two-column"><section><h2>Your enrolment requests</h2>{!data.enrolments.length && <p>No requests yet. Choose a programme to get started.</p>}<div className="portal-request-list">{data.enrolments.map(e => <article className="portal-card" key={e.id}><span className={`portal-badge ${e.status}`}>{e.status}</span><h3>{programName(e.program)}</h3><p>Requested {new Date(e.created_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</p>{e.message && <p>{e.message}</p>}{e.status === "pending" && <button className="portal-inline-button" disabled={busy} onClick={() => save({ action: "withdraw", id: e.id }, "Your request was withdrawn.")}>Withdraw request</button>}{e.status === "declined" && <p>Contact the team to discuss alternatives.</p>}</article>)}</div></section><section className="portal-card" id="request"><span className="eyebrow">TAKE THE NEXT STEP</span><h2>Request a programme</h2><p>This sends a request for review. It does not confirm a place or take payment.</p><form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); save({ action: "request", program: f.get("program"), message: f.get("message") }, "Your request is saved. Check here for updates from the team."); }}><fieldset disabled={busy} className="portal-fieldset"><label>Programme<select name="program" required defaultValue=""><option value="" disabled>Select a programme</option>{programs.map(p => <option key={p.slug} value={p.slug} disabled={data.enrolments.some(e => e.program === p.slug && ["pending", "approved"].includes(e.status))}>{p.name}</option>)}</select></label><label>Your learning goals <span>(optional)</span><textarea name="message" maxLength={1000} rows={4}/></label><button className="button" type="submit">{busy ? "Saving…" : "Send enrolment request"}<ArrowUpRight size={17}/></button></fieldset></form></section></div>}
      {tab === "profile" && <div className="portal-two-column"><section className="portal-card"><UserRound size={26}/><h2>Your profile</h2><p>{data.user.name}<br/>{data.user.email}</p><form key={JSON.stringify(data.profile)} onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); save({ action: "profile", phone: f.get("phone"), college: f.get("college") }, "Your profile has been updated."); }}><fieldset disabled={busy} className="portal-fieldset"><label>Phone number <span>(optional)</span><input name="phone" type="tel" autoComplete="tel" maxLength={20} defaultValue={data.profile.phone}/></label><label>College <span>(optional)</span><input name="college" maxLength={160} defaultValue={data.profile.college}/></label><button className="button" type="submit">Save profile <ArrowUpRight size={17}/></button></fieldset></form></section><PasswordForm/></div>}
    </>}
  </PortalFrame>;
}
function PasswordForm() {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  return <section className="portal-card"><ShieldCheck size={26}/><h2>Account security</h2><p>Changing your password signs out your other devices.</p><form onSubmit={async e => { e.preventDefault(); const form=e.currentTarget, f=new FormData(form); if (f.get("next")!==f.get("confirm")) { setError("Your new passwords don’t match."); return; } setBusy(true); setError(""); try { await portalFetch("/api/auth/change-password", { currentPassword:f.get("current"),newPassword:f.get("next"),revokeOtherSessions:true }); form.reset(); setError("Password updated successfully."); } catch(err) { setError(err instanceof Error?err.message:"Please try again."); } finally { setBusy(false); } }}><fieldset disabled={busy} className="portal-fieldset"><label>Current password<input name="current" type="password" autoComplete="current-password" required maxLength={128}/></label><label>New password<input name="next" type="password" autoComplete="new-password" required minLength={12} maxLength={128}/></label><label>Confirm new password<input name="confirm" type="password" autoComplete="new-password" required minLength={12} maxLength={128}/></label><button className="button secondary" type="submit">Update password</button></fieldset><p role="status">{error}</p></form></section>;
}
