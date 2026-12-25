import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
export default function sitemap(): MetadataRoute.Sitemap {
  const u = siteUrl();
  return ["", "/cadastro", "/r/cantina-da-nonna", "/r/faisca-burger", "/r/quintal-cafe", "/privacidade", "/termos"].map((p, i) => ({ url: `${u}${p}`, changeFrequency: i < 5 ? "weekly" : "yearly", priority: i === 0 ? 1 : i < 5 ? 0.7 : 0.2 }));
}
