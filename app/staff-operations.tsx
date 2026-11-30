"use client";
import { useEffect, useState } from "react";
import { portalFetch } from "./portal-client";
import { programName } from "./student-dashboard";

type Enquiry = { id:string; name:string; email:string; phone:string; program:string; kind:string; created_at:number; follow_up_status:string; staff_notes:string; revision:number; message:string; institution:string; designation:string; department:string; studentCount:string; mode:string };
type Notification = { id:string; student_name:string; program:string; event:string; status:string; attempts:number; created_at:number };
type Data = { items:(Enquiry | Notification)[]; hasMore:boolean };
const deliveryLabels: Record<string,string> = { pending:"Waiting", sending:"Sending", sent:"Accepted by email provider", captured:"Captured locally — not emailed", failed:"Failed — retry available", not_configured:"Email setup required", needs_review:"Check provider log before contacting student" };

export default function StaffOperations({ view }: { view:"enquiries" }) {
  const [status,setStatus] = useState("new");
  const [page,setPage] = useState(0);
  const [refresh,setRefresh] = useState(0);
  const [data,setData] = useState<Data|null>(null);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [busy,setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    setData(null); setError("");
    portalFetch<Data>(`/api/admin/operations?view=${view}&status=${status}&page=${page}`).then(result => { if(active) setData(result); }).catch(e => { if(active) setError(e.message); });
    return () => { active = false; };
  }, [view,status,page,refresh]);
  async function save(body:unknown) {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await portalFetch<{delivery?:string}>("/api/admin/operations",body);
      setNotice(result.delivery ? deliveryLabels[result.delivery] || result.delivery : "Enquiry updated.");
      setRefresh(n => n+1);
    } catch(e) { setError(e instanceof Error ? e.message : "Please try again."); }
    finally { setBusy(false); }
  }
  return <section aria-label={"Enquiry inbox"}>
    <div className="portal-section-title"><h2>{"Enquiry inbox"}</h2>
      {view === "enquiries" && <label>Show<select disabled={busy} value={status} onChange={e=>{setStatus(e.target.value);setPage(0);}}><option value="new">New</option><option value="contacted">Contacted</option><option value="resolved">Resolved</option></select></label>}
      <button className="button secondary" disabled={busy} onClick={()=>setRefresh(n=>n+1)}>Refresh</button>
    </div>
    {error && <p className="portal-alert" role="alert">{error}</p>}
    <p role="status">{notice}</p>
    {!data ? <p role="status">{error ? "Use Refresh to load the latest records." : "Loading…"}</p> : <>
      {!data.items.length && <div className="portal-empty"><h3>`No ${status} enquiries.`</h3><p>Website form submissions appear here automatically.</p></div>}
      <div className="portal-course-grid">{data.items.map(item => view === "enquiries" ? <EnquiryCard key={`${item.id}-${(item as Enquiry).revision}`} enquiry={item as Enquiry} busy={busy} onSave={save}/> : <article className="portal-card" key={item.id}>
        <span className="portal-badge">{deliveryLabels[(item as Notification).status] || (item as Notification).status}</span>
        <h3>{(item as Notification).student_name}</h3><p>{programName(item.program)} · {(item as Notification).event}</p>
        <p>{new Date(item.created_at).toLocaleString("en-IN")} · {(item as Notification).attempts} attempt(s)</p>
        {["pending","failed","not_configured","sending"].includes((item as Notification).status) && <button className="button secondary" disabled={busy} onClick={()=>save({action:"retry",id:item.id})}>Retry notification</button>}
      </article>)}</div>
      <div className="portal-actions"><button className="button secondary" disabled={page===0||busy} onClick={()=>setPage(n=>n-1)}>Previous</button><span>Page {page+1}</span><button className="button secondary" disabled={!data.hasMore||busy} onClick={()=>setPage(n=>n+1)}>Next</button></div>
    </>}
  </section>;
}

function EnquiryCard({enquiry:e,busy,onSave}:{enquiry:Enquiry;busy:boolean;onSave:(body:unknown)=>Promise<void>}) {
  return <article className="portal-card staff-enquiry-card"><span className="portal-badge">{e.kind === "college" ? "College enquiry" : "Student enquiry"}</span><h3>{e.name}</h3><p>{programName(e.program)} · {new Date(e.created_at).toLocaleDateString("en-IN")}</p><p><a href={`mailto:${e.email}`}>{e.email}</a><br/><a href={`tel:${e.phone.replace(/[^+\d]/g,"")}`}>{e.phone}</a></p>
    {e.institution && <p><strong>{e.institution}</strong><br/>{[e.designation,e.department,e.studentCount ? `${e.studentCount} students` : "",e.mode].filter(Boolean).join(" · ")}</p>}
    {e.message && <p className="staff-enquiry-message">{e.message}</p>}
    <form onSubmit={event=>{event.preventDefault();const form=new FormData(event.currentTarget);void onSave({action:"enquiry",id:e.id,revision:e.revision,status:form.get("status"),notes:form.get("notes")});}}>
      <fieldset className="portal-fieldset" disabled={busy}><label>Follow-up status<select name="status" defaultValue={e.follow_up_status}><option value="new">New</option><option value="contacted">Contacted</option><option value="resolved">Resolved</option></select></label><label>Private staff notes<textarea name="notes" defaultValue={e.staff_notes} rows={3} maxLength={2000}/></label><button className="button" type="submit">Save follow-up</button></fieldset>
    </form>
  </article>;
}
