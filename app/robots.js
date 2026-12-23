import { SITE_URL } from "@/lib/seo.js";
export default function robots() {
  return {
    rules: [{
      userAgent: "*",
      allow: ["/", "/media-kit", "/pricing", "/audience", "/negotiate", "/utm"],
      disallow: ["/dashboard", "/pipeline", "/calendar", "/money", "/settings", "/placements/", "/proof/", "/api/", "/go/"],
    }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
