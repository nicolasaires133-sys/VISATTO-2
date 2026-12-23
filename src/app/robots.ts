import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/painel", "/acesso/", "/escanear/", "/redefinir-senha", "/r/*/pedido/", "/r/*/conta"] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
