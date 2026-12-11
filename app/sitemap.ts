import type { MetadataRoute } from "next";

const ROUTES = ["", "/about", "/explore", "/voice", "/people", "/mind", "/build", "/impact", "/streak", "/profile-forge", "/opportunities", "/challenges", "/partners", "/immersion", "/connect", "/leadership"];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return ROUTES.map((r) => ({ url: `${base}${r}`, changeFrequency: "weekly", priority: r === "" ? 1 : 0.7 }));
}
