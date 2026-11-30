import { business, programs } from "./content";
import { learningGuides } from "./learning-guides";
export default function sitemap() {
  return [
    "",
    "/programs",
    "/find-program",
    "/resources",
    ...learningGuides.map(g => "/resources/" + g.slug),
    ...programs.map((p) => "/programs/" + p.slug),
    "/projects",
    "/for-colleges",
    "/about",
    "/learning",
    "/contact",
    "/privacy",
    "/terms",
  ].map((path) => ({
    url: (process.env.APP_URL || business.website) + path,
    changeFrequency: "monthly" as const,
    priority: path === "" ? 1 : 0.7,
  }));
}

