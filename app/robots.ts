import { business } from "./content";
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/dashboard", "/admin", "/login"] },
    sitemap: (process.env.APP_URL || business.website) + "/sitemap.xml",
  };
}
