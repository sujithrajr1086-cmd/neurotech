"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  ArrowRight,
  Menu,
  X,
  Check,
  Monitor,
  Code2,
  BarChart3,
  BrainCircuit,
  Shapes,
  ChevronDown,
  BookOpen,
  Layers,
  GraduationCap,
  House,
  Info,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import { business as b, programs } from "./content";
import ProgramVisual from "./program-visual";
import LearningTimeline from "./learning-timeline";
import { PageMotion, FlowTrails } from "./brand-motion";
import { CourseSelector, ProgramCatalogue, Finder, ResourceHub, GuideArticle, GuideCards, Curriculum, OutlineDownload } from "./discovery";
const icons = [Code2, BarChart3, BrainCircuit, Shapes];

const navIcons=[House,BookOpen,Layers,Shapes,GraduationCap,BookOpen,Info,Mail];
const navigation=[['Home','/'],['Programs','/programs'],['Project Guidance','/projects'],['How We Teach','/learning'],['For Colleges','/for-colleges'],['Learning Hub','/resources'],['About NeuroTech','/about'],['Contact & Enquiries','/contact']];
function SidebarLinks({onNavigate}:{onNavigate?:()=>void}){const path=usePathname();return <><p className="sidebar-label">EXPLORE NEUROTECH</p><nav aria-label="Sidebar navigation">{navigation.map(([label,url],i)=>{const Icon=navIcons[i];return <a key={url} href={url} onClick={onNavigate} aria-current={path===url||(url==='/programs'&&path.startsWith('/programs/'))?'page':undefined}><Icon size={18} strokeWidth={1.7}/>{label}<ArrowUpRight size={15}/></a>})}</nav><div className="sidebar-help"><span>Not sure where to start?</span><a href="/find-program" onClick={onNavigate}>Find my programme <ArrowUpRight size={16}/></a></div></>}
function Sidebar(){return <aside className="site-sidebar"><SidebarLinks/></aside>}

export function Header() {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
    if (!open) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; };
  }, [open]);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="announcement">
        <span>Practical learning. Real possibilities.</span>
        <a href="/for-colleges">
          Bring NeuroTech to your campus <ArrowUpRight size={14} />
        </a>
      </div>
      <header><div className="header-brand">
        <a className="wordmark" href="/" aria-label="NeuroTech Solutions home">
          <span>
            NEURO<span>TECH</span>
          </span>
          <small>S O L U T I O N S</small>
        </a>
        <span className="header-descriptor">Technology Training &amp; Project Solutions</span></div>
        <nav aria-label="Main navigation">
          <details className="header-program-menu"><summary>Programmes <ChevronDown size={13}/></summary><div>{programs.map(p=><a key={p.slug} href={'/programs/'+p.slug}>{p.short}<ArrowUpRight size={14}/></a>)}<a href="/programs">Compare programmes <ArrowRight size={14}/></a><a href="/find-program">Find my fit <ArrowRight size={14}/></a></div></details>
          <a href="/for-colleges">For Colleges</a>
          <a href="/resources">Learning Hub</a>
          <a href="/contact">Contact</a>
        </nav>

        <a className="nav-phone" href="/contact">
          <Mail size={15} />
          <span>Contact us</span>
        </a>
        <button
          className="menu-toggle"
          aria-label="Open navigation"
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen(true)}
        >
          <Menu />
        </button>
      </header>
      <dialog
        ref={dialog}
        id="mobile-navigation"
        className="mobile-menu"
        aria-label="Site navigation"
        onCancel={() => setOpen(false)}
        onClose={() => setOpen(false)}
      >
        <button aria-label="Close navigation" onClick={() => setOpen(false)}>
          <X />
        </button>
        <SidebarLinks onNavigate={()=>setOpen(false)}/>
        <a href="/contact">Contact details</a>
      </dialog>
    </>
  );
}
export function Footer(){return <footer className="compact-footer slim-footer"><small>© {new Date().getFullYear()} NeuroTech Solutions</small><nav aria-label="Legal"><a href="/privacy">Privacy</a><a href="/terms">Terms</a></nav></footer>}
export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <PageMotion />
      <Sidebar/>
      <div className="page-workspace"><main id="main">{children}</main><Footer /></div>
    </>
  );
}
export function Button({
  href,
  children,
  secondary = false,
}: {
  href: string;
  children: React.ReactNode;
  secondary?: boolean;
}) {
  return (
    <a className={"button " + (secondary ? "secondary" : "")} href={href}>
      {children}
      <ArrowUpRight size={18} />
    </a>
  );
}
export function ProgramCards({ filter = "All" }: { filter?: string }) {
  return (
    <div className="program-grid">
      {programs
        .filter((p) => filter === "All" || p.category === filter)
        .map((p) => {
          const i = programs.indexOf(p);
          const Icon = icons[i];
          return (
            <a
              className="program-card"
              key={p.slug}
              href={"/programs/" + p.slug}
            >
              <div className="card-top">
                <Icon size={29} strokeWidth={1.5} />
                <span>0{i + 1}</span>
              </div>
              <small>{p.tag}</small>
              <h3>{p.name}</h3>
              <p>{p.description}</p>
              <div className="card-link">
                Explore program <ArrowUpRight size={19} />
              </div>
            </a>
          );
        })}
    </div>
  );
}
export function CollegeCTA() {
  return (
    <section className="college-cta section">
      <div>
        <span className="eyebrow">FOR COLLEGES & INSTITUTIONS</span>
        <h2>
          Bring practical learning
          <br />
          to your campus.
        </h2>
        <p>
          Training and project guidance tailored to your college.
        </p>
        <Button href="/for-colleges">Request a College Discussion</Button>
      </div>
      <div className="college-side">
        <GraduationCap size={56} strokeWidth={1} />
        <span>
          YOUR STUDENTS.
          <br />
          THEIR NEXT CHAPTER.
        </span>

      </div>
    </section>
  );
}
export function HomePage() {
  return (
    <Shell>
      <section className="hero discovery-hero">
        <FlowTrails />
        <div className="hero-copy">
          <div className="hero-label">
            <span />
            LIVE TRAINING FOR STUDENTS
          </div>
          <h1>
            Learn by doing.<br />
            <span>Grow with purpose.</span>
          </h1>
          <p>
            Python, data analytics, AI and aptitude—with guided practice and project support.
          </p>
          <div className="hero-actions">
            <Button href="/programs">Explore Programs</Button>
            <a className="hero-secondary" href="/find-program">
              Help me choose <ArrowUpRight size={18} />
            </a>
          </div>
          
          <div className="hero-meta">
            <span>
              <Monitor size={15} />
              Live online learning
            </span>
            <span>
              <Code2 size={15} />
              Practice-first approach
            </span>
          </div>
        </div>
        <CourseSelector />
      </section>
      <section className="section home-programs" aria-labelledby="program-directory-title">
        <div className="section-heading"><div><span className="eyebrow">CHOOSE YOUR DIRECTION</span><h2 id="program-directory-title">Explore our programmes.</h2></div><a className="text-link" href="/programs">All programs <ArrowUpRight size={18}/></a></div>
        <ProgramCatalogue compact/>
      </section>
      <section className="section home-resources"><div className="section-heading"><div><span className="eyebrow">LEARN SOMETHING TODAY</span><h2>Free learning guides.</h2></div><a className="text-link" href="/resources">Visit the learning hub <ArrowUpRight size={18}/></a></div><GuideCards/></section>
      <CollegeCTA/>
    </Shell>
  );
}
export function LearningPage(){return <Shell><div className="learning-page"><section className="learning-journey" aria-labelledby="learning-title">
      <div className="journey-container">
          <div className="journey-heading">
            <div className="journey-heading-title">
              <span className="eyebrow">HOW WE TEACH</span>
              <h1 id="learning-title">From curiosity to capability<span>.</span></h1>
            </div>
            <div className="journey-heading-summary">
              <p>Six steps from choosing a programme to presenting your work.</p>
            </div>
          </div>
        <LearningTimeline />
      </div>
      </section>
<section className="page-next"><Button href="/programs">Choose your program</Button></section></div></Shell>}
export function ContactBlock({ page = false }: { page?: boolean } = {}) {
  const Heading = page ? "h1" : "h2";
  return (
    <section className="section contact-block">
      <div>
        <span className="eyebrow">YOUR NEXT STEP STARTS HERE</span>
        <Heading>
          Contact us.
        </Heading>
        <p className="contact-intro">Ask about programmes, schedules and fees.</p>
        <dl className="contact-details">
          <div><dt><Phone size={18} aria-hidden="true" /> WhatsApp us</dt><dd><a href={b.whatsapp} aria-label="Chat with NeuroTech on WhatsApp at +91 6385909630">{b.phone} <ArrowUpRight size={17} aria-hidden="true" /></a></dd></div>
          <div><dt><Mail size={18} aria-hidden="true" /> Email us</dt><dd><a href={"mailto:" + b.email}>{b.email}</a></dd></div>
          <div><dt><MapPin size={18} aria-hidden="true" /> Based in Dindigul</dt><dd>{b.address}</dd></div>
        </dl>
      </div>
      <EnquiryForm />
    </section>
  );
}
export function EnquiryForm({
  college = false,
  program = "",
}: {
  college?: boolean;
  program?: string;
}) {
  const [mode, setMode] = useState(college ? "college" : "student");
  const [state, setState] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const key = useRef("");
  const lastSubmission = useRef("");
  const started = useRef(Date.now());
  const formRef = useRef<HTMLFormElement>(null);
  const [initialProgram, setInitialProgram] = useState(program);
  useEffect(() => {
    if (program) return;
    const query = new URLSearchParams(window.location.search);
    const requested = query.get("program") || "";
    if ([...programs.map(p => p.slug), "projects", "guidance"].includes(requested)) {
      setInitialProgram(requested);
      const field = formRef.current?.elements.namedItem("program");
      if (field instanceof HTMLSelectElement) field.value = requested;
    }
  }, [program]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity() || busy) return;
    setBusy(true);
    setState("");
    const data = Object.fromEntries(new FormData(form));
    const fingerprint = JSON.stringify({ ...data, kind: mode });
    if (!key.current || lastSubmission.current !== fingerprint) {
      key.current = crypto.randomUUID();
      lastSubmission.current = fingerprint;
    }
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          kind: mode,
          idempotencyKey: key.current,
          startedAt: started.current,
        }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok)
        throw Error(
          body.error ||
            "Your enquiry could not be saved. Please try again or call us.",
        );
      setDone(true);
      setState(
        "Your enquiry has been saved. Thank you for sharing your requirements.",
      );
    } catch (err) {
      setState(
        err instanceof Error ? err.message : "Please try again or call us.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="enquiry">
      <div className="form-tabs" role="group" aria-label="Enquiry type">
        <button
          type="button"
          disabled={busy}
          className={mode === "student" ? "active" : ""}
          aria-pressed={mode === "student"}
          onClick={() => {
            setMode("student");
            setDone(false);
            setState("");
            key.current = "";
          }}
        >
          I’m a student
        </button>
        <button
          type="button"
          disabled={busy}
          className={mode === "college" ? "active" : ""}
          aria-pressed={mode === "college"}
          onClick={() => {
            setMode("college");
            setDone(false);
            setState("");
            key.current = "";
          }}
        >
          I represent a college
        </button>
      </div>
      {done ? (
        <div className="success" role="status">
          <Check size={38} />
          <h3>Thank you for reaching out.</h3>
          <p>{state}</p>
          <a href="/contact">Contact details</a>
        </div>
      ) : (
        <form ref={formRef} method="post" onSubmit={submit} aria-busy={busy}>
          <h3>
            {mode === "college"
              ? "Let’s discuss your institution’s needs."
              : "Find your learning pathway."}
          </h3>
          <div className="form-grid">
            {mode === "college" && (
              <Field label="Institution name" name="institution" />
            )}
            <Field
              label={mode === "college" ? "Contact person" : "Your name"}
              name="name"
            />
            <Field
              label="Phone number"
              name="phone"
              type="tel"
              pattern="[+0-9 \(\)\-]{10,20}"
            />
            <Field label="Email address" name="email" type="email" />
            {mode === "college" && (
              <>
                <Field label="Designation" name="designation" />
                <Field label="Department" name="department" />
                <Field
                  label="Estimated student count"
                  name="studentCount"
                  type="number"
                />
                <label>
                  Preferred mode
                  <select name="mode">
                    <option>Online / Google Meet</option>
                    <option>Discuss with the team</option>
                  </select>
                </label>
              </>
            )}
            <label className="full">
              {mode === "college" ? "Preferred program" : "I’m interested in"}
              <select name="program" required defaultValue={initialProgram}>
                <option value="">Select a program</option>
                {programs.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name}
                  </option>
                ))}
                <option value="projects">Practical project guidance</option>
                <option value="guidance">Help me choose</option>
              </select>
            </label>
            <label className="full">
              Anything you’d like us to know? <span>(optional)</span>
              <textarea
                name="message"
                maxLength={2000}
                rows={3}
                placeholder="Tell us about your learning goals…"
              />
            </label>
          </div>
          <div className="honeypot" aria-hidden="true">
            <label>
              Website
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <label className="consent">
            <input name="consent" type="checkbox" required value="yes" />
            <span>
              I agree to be contacted about this enquiry and have read the{" "}
              <a href="/privacy">Privacy Policy</a>.
            </span>
          </label>
          {state && (
            <p className="form-error" role="alert">
              {state}
            </p>
          )}
          <button className="button" disabled={busy} type="submit">
            {busy
              ? "Saving your enquiry…"
              : mode === "college"
                ? "Request a Discussion"
                : "Send Enquiry"}
            <ArrowUpRight size={18} />
          </button>
        </form>
      )}
    </div>
  );
}
function Field({
  label,
  name,
  type = "text",
  pattern,
}: {
  label: string;
  name: string;
  type?: string;
  pattern?: string;
}) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        required
        maxLength={160}
        min={type === "number" ? 1 : undefined}
        max={type === "number" ? 100000 : undefined}
        pattern={pattern}
        autoComplete={
          name === "name"
            ? "name"
            : name === "email"
              ? "email"
              : name === "phone"
                ? "tel"
                : undefined
        }
      />
    </label>
  );
}
export function ProgramsPage() {
  return <Shell><section className="section page-intro catalogue-page"><span className="eyebrow">FIND YOUR DIRECTION</span><h1>Our programmes.</h1><p>Compare courses and find your starting point.</p><ProgramCatalogue/><p className="fine-print">{b.fee}. Schedules and fees are confirmed before registration.</p><a className="project-strip" href="/projects">Looking for practical project guidance? <ArrowUpRight/></a></section></Shell>;
}
export function FinderPage(){return <Shell><Finder/></Shell>}
export function ResourcesPage(){return <Shell><ResourceHub/></Shell>}
export function ResourcePage({slug}:{slug:string}){return <Shell><GuideArticle key={slug} slug={slug}/></Shell>}
export function ProgramPage({ slug }: { slug: string }) {
  const p = programs.find((p) => p.slug === slug)!;
  return (
    <Shell>
      <section className="section page-intro">
        <a className="breadcrumb" href="/programs">
          Programs / {p.short}
        </a>

        <h1>{p.name}</h1>
        <p>{p.description}</p>
        <div className="course-page-actions"><Button href="#enquire">Enquire about this program</Button><OutlineDownload slug={slug}/></div>
        <div className="course-facts" aria-label="Program overview"><span><Monitor size={17}/> Live online · Google Meet</span><span><BookOpen size={17}/> Approximately 45 hours</span><span><Layers size={17}/> Guided practice & projects</span></div>
        <div className="detail-layout course-layout">
          <article>
            <span className="eyebrow">PROGRAM OVERVIEW</span>
            <h2>Course details</h2>
            <h3>Who it’s for</h3>
            <p>{p.audience}</p>
            <h3>What you’ll learn</h3>
            <Curriculum slug={slug}/>
            <h3>Put it into practice</h3>
            <p>{p.activity}</p>
            <ProgramVisual slug={slug} />
            <h3>Your learning outcome</h3>
            <p>{p.outcome}</p>
          </article>
          <aside>
            <span className="eyebrow">FEES & REGISTRATION</span>
            <h3>{b.fee}</h3>
            <p>Contact us for this program’s current fee.</p>
            <p className="fine-print">{b.note}</p>
            <Button href="#enquire">Ask about this program</Button>
          </aside>
        </div>
      </section>
      <section className="section contact-block" id="enquire">
        <div>
          <span className="eyebrow">LET’S FIND YOUR STARTING POINT</span>
          <h2>
            Enquire about {p.short}
          </h2>
          <p>
            Get the current schedule and fees.
          </p>
        </div>
        <EnquiryForm program={p.slug} />
      </section>
    </Shell>
  );
}
export function CollegesPage() {
  return (
    <Shell>
      <section className="section page-intro">
        <span className="eyebrow">FOR COLLEGES & INSTITUTIONS</span>
        <h1>
          Your students.
          <br />
          <span className="cyan">Their next chapter.</span>
        </h1>
        <p>
          Technical training, aptitude sessions and project guidance for your students.
        </p>
        <Button href="#discussion">Request a College Discussion</Button>
        <div className="method-grid college-services">
          {[
            [
              "Awareness sessions",
              "A free introductory demo, subject to college approval.",
            ],
            [
              "Technical training",
              "Structured programs in Python, Data Analytics, and AI/ML.",
            ],
            [
              "Project guidance",
              "Guidance from project planning to presentation.",
            ],
            [
              "Aptitude preparation",
              "Quantitative aptitude, reasoning, and problem-solving practice.",
            ],
            [
              "Flexible online delivery",
              "Google Meet sessions around your academic calendar.",
            ],
            [
              "Customized programs",
              "Duration, batch size and fees tailored to your institution.",
            ],
          ].map(([h, p], index) => (
            <article key={h}>
              <div className="college-service-top"><span className="college-service-icon">{[<Info key="awareness"/>, <Code2 key="training"/>, <Layers key="projects"/>, <BrainCircuit key="aptitude"/>, <Monitor key="online"/>, <GraduationCap key="custom"/>][index]}</span><span>0{index + 1}</span></div>
              <h3>{h}</h3>
              <p>{p}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="section contact-block" id="discussion">
        <div>
          <span className="eyebrow">LET’S PLAN TOGETHER</span>
          <h2>
            Tell us about
            <br />
            your institution.
          </h2>
          <p>
            For principals, Training & Placement Officers, department heads, and
            faculty coordinators.
          </p>
          <a className="text-link" href="/contact">Contact the NeuroTech team <ArrowUpRight size={16} /></a>
        </div>
        <EnquiryForm college />
      </section>
    </Shell>
  );
}
export function AboutPage() {
  return (
    <Shell>
      <section className="section page-intro">
        <span className="eyebrow">ABOUT NEUROTECH</span>
        <h1>
          Learn with purpose.
          <br />
          <span className="cyan">Build with understanding.</span>
        </h1>
        <div className="detail-layout">
          <article>
            <p>
              Based in Dindigul, Tamil Nadu, NeuroTech Solutions provides technical and aptitude training for college students.
            </p>
            <h2>Connecting knowledge to practice.</h2>
            <p>
              Our live sessions combine core concepts, guided exercises and project work.
            </p>

            <h3>Our commitment</h3>
            <p>
              Structured content. Practical examples. Clear communication.
              Training adapted to student needs, with continuous improvement.
            </p>
            <Button href="/programs">Explore Programs</Button>
          </article>
          <img
            className="about-logo"
            src="/neurotech-logo.png"
            width="450"
            height="450"
            alt="NeuroTech — Technology Training & Project Solutions"
          />
        </div>
      </section>

    </Shell>
  );
}
export function ProjectsPage() {
  return (
    <Shell>
      <section className="section page-intro projects-page">
        <div className="project-hero"><div className="project-hero-copy">
        <span className="eyebrow">PRACTICAL PROJECTS & GUIDANCE</span>
        <h1>
          From “I understand”
          <br />
          <span className="cyan">to “I built this.”</span>
        </h1>
        <p>
          Get support to plan, build and present your technical project.
        </p>
        <Button href="/contact?program=projects">Discuss project guidance</Button>
        </div><div className="project-blueprint" aria-hidden="true"><div className="blueprint-top"><span>PROJECT WORKSPACE</span><span>01 — 04</span></div><div className="blueprint-window"><div className="blueprint-dots"><i/><i/><i/></div><Code2 size={64} strokeWidth={1}/><div className="blueprint-lines"><i/><i/><i/></div></div><div className="blueprint-check"><Check size={18}/> Built through practice</div><span className="blueprint-orbit"><Layers size={30}/></span></div></div>
        <div className="project-process">
        <h2 className="project-process-label"><Layers size={18} /> YOUR PROJECT JOURNEY</h2>
        <div className="method-grid project-steps">
          {[
            [
              "Understand",
              "Define the problem and project scope.",
            ],
            [
              "Develop",
              "Build your solution with guided practice.",
            ],
            [
              "Evaluate",
              "Test your work and review the results.",
            ],
            [
              "Present",
              "Explain your approach and demonstrate your work.",
            ],
          ].map(([h, p], index) => (
            <article key={h}>
              <div className="project-step-top"><span className="project-step-icon">{index === 0 ? <BrainCircuit size={22} /> : index === 1 ? <Code2 size={22} /> : index === 2 ? <Check size={22} /> : <Monitor size={22} />}</span><span className="project-step-badge">STEP 0{index + 1}</span></div>
              <h3>{h}</h3>
              <p>{p}</p>

            </article>
          ))}
        </div>
        </div>
        <p className="project-scope-note">
          Project scope, support, and deliverables are discussed before
          registration. No specific project or certification is promised.
        </p>
      </section>
    </Shell>
  );
}
export function ContactPage() {
  return (
    <Shell>
      <div className="page-contact">
        <ContactBlock page />
      </div>
    </Shell>
  );
}
export function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  return (
    <Shell>
      <section className="section legal">
        <span className="eyebrow">NEUROTECH SOLUTIONS</span>
        <h1>{kind === "privacy" ? "Privacy Policy" : "Terms of Use"}</h1>
        {kind === "privacy" ? (
          <>
            <h2>Information you choose to share</h2>
            <p>
              When you submit an enquiry, we collect the contact details,
              program interest, and message you provide. College enquiries also
              include institutional details. We use this information to respond
              to the enquiry and discuss training requirements.
            </p>
            <h2>Storage and access</h2>
            <p>
              Enquiries are stored in the website’s database. Information is
              intended for the NeuroTech team’s enquiry handling. Technical
              service providers process data to operate the website. Please
              avoid including sensitive personal information in your message.
            </p>
            <h2>Student accounts</h2>
            <p>
              Existing student accounts store a name, email address, and securely hashed
              password. Profile details,
              enrolment requests, and programme access are stored in the website’s
              database. Authorised NeuroTech staff use these details to manage
              enrolment and share learning resources. Session records may include
              your IP address and browser information for account security.
            </p>
            <p>
              Student account creation, verification email, password recovery email, and enrolment email notifications are unavailable. Contact us for account assistance. External learning links may lead to services with their own privacy policies and access requirements.
            </p>
            <h2>Your choices</h2>
            <p>
              Contact {b.email} to request access, correction, or deletion of
              your enquiry or student account, or to withdraw permission for further contact. You
              can also use the phone or email links without submitting a form.
            </p>
            <h2>Cookies and preferences</h2>
            <p>
              Learning guide checklists save completion progress in this browser only. Clear your browser’s site data to remove it. No marketing analytics or advertising trackers have been added.
              Essential session cookies keep you signed in and protect your account.
              You can sign out at any time. The hosting provider may also use
              essential security cookies.
            </p>
          </>
        ) : (
          <>
            <h2>Website information</h2>
            <p>
              This website describes NeuroTech Solutions’ proposed training and
              project guidance. Topics, schedules, fees, batch size, and
              duration depend on the selected program and institutional
              requirements. Confirm details directly before registration or
              payment.
            </p>
            <h2>Learning outcomes</h2>
            <p>
              Training supports practical skill development and preparation.
              Employment, placements, salary outcomes, and certifications are
              not guaranteed.
            </p>
            <h2>Enquiries and registration</h2>
            <p>
              Submitting an enquiry does not enroll you in a program or create a
              payment obligation. Enrollment, payment, cancellation, and refund
              terms must be confirmed with NeuroTech before registration. This
              website does not accept payments.
            </p>
            <h2>Acceptable use</h2>
            <p>
              Keep your account credentials private. Creating an account or requesting
              a programme does not guarantee admission or confirm payment. Learning
              resources become available after staff approval. Do not share private
              class links or materials without permission.
            </p>
            <p>
              Provide accurate information in enquiries. Do not misuse the
              forms, impersonate others, or interfere with the website’s
              operation.
            </p>
          </>
        )}
        <h2>Contact</h2>
        <p>
          {b.name}
          <br />
          {b.address}
        </p>
        <a href={"mailto:" + b.email}>{b.email}</a>
      </section>
    </Shell>
  );
}







