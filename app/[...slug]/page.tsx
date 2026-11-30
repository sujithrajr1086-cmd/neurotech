import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ProgramsPage,
  ProgramPage,
  CollegesPage,
  AboutPage,
  ProjectsPage,
  ContactPage,
  LegalPage,
  LearningPage,
  FinderPage,
  ResourcesPage,
  ResourcePage,
} from "../site";
import { programs, business } from "../content";
import { learningGuides } from "../learning-guides";
const pages: Record<string, [string, string]> = {
  "find-program": ["Find your programme", "Find a learning starting point based on your interests and experience."],
  resources: ["Learning hub", "Practical beginner guides and learning checklists from NeuroTech."],
  login: ["Learner enrolment", "Explore enrolment and preview upcoming NeuroTech learner accounts."],
  learning: ["How We Teach", "Explore NeuroTech’s practical learning journey and six-step training methodology."],
  programs: [
    "Programs",
    "Explore Python, Data Analytics, AI/ML and Aptitude training for college students.",
  ],
  "for-colleges": [
    "For Colleges",
    "Discuss awareness sessions, technical training and project guidance for your institution.",
  ],
  about: [
    "About",
    "Meet NeuroTech Solutions, an education and technology training initiative in Dindigul.",
  ],
  projects: [
    "Project Guidance",
    "Learn to understand, develop, evaluate and present practical projects.",
  ],
  contact: [
    "Contact",
    "Call 6385909630 or enquire about NeuroTech training programs.",
  ],
  privacy: [
    "Privacy Policy",
    "How NeuroTech handles your enquiry information.",
  ],
  terms: [
    "Terms of Use",
    "Information about programs, enquiries and use of this website.",
  ],
};
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const path = (await params).slug.join("/");
  const program = programs.find((p) => "programs/" + p.slug === path);
  const guide = learningGuides.find(g => "resources/" + g.slug === path);
  const title = program?.name ?? guide?.title ?? pages[path]?.[0] ?? "Page not found";
  const description = program?.description ?? guide?.summary ?? pages[path]?.[1];
  return {
    title: title + " | NeuroTech Solutions",
    description,
    alternates: { canonical: (process.env.APP_URL || business.website) + "/" + path },
    openGraph: {
      title: title + " | NeuroTech Solutions",
      description,
      url: (process.env.APP_URL || business.website) + "/" + path,
    },
    ...(path === "login" || (!pages[path] && !program && !guide)
      ? { robots: { index: false, follow: false } }
      : {}),
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const path = (await params).slug.join("/");
  const guide = learningGuides.find(g => "resources/" + g.slug === path);
  if (guide) return <ResourcePage slug={guide.slug}/>;
  const p = programs.find((p) => "programs/" + p.slug === path);
  if (p)
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Course",
              name: p.name,
              description: p.description,
              provider: {
                "@type": "Organization",
                name: business.name,
                url: business.website,
              },
            }),
          }}
        />
        <ProgramPage slug={p.slug} />
      </>
    );
  switch (path) {
    case "find-program": return <FinderPage/>;
    case "resources": return <ResourcesPage/>;
    case "learning": return <LearningPage/>;
    case "programs":
      return <ProgramsPage />;
    case "for-colleges":
      return <CollegesPage />;
    case "about":
      return <AboutPage />;
    case "projects":
      return <ProjectsPage />;
    case "contact":
      return <ContactPage />;
    case "privacy":
      return <LegalPage kind="privacy" />;
    case "terms":
      return <LegalPage kind="terms" />;
    default:
      notFound();
  }
}

