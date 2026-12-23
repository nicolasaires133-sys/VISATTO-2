import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
export default function sitemap(): MetadataRoute.Sitemap {
  const u = siteUrl();
  return ["", "/cadastro", "/r/cantina-da-nonna", "/privacidade", "/termos"].map((p, i) => ({ url: `${u}${p}`, changeFrequency: i < 3 ? "weekly" : "yearly", priority: i === 0 ? 1 : i < 3 ? 0.7 : 0.2 }));
}
