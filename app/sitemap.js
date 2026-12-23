import { SITE_URL } from "@/lib/seo.js";
// Public, indexable pages only. Desk, pipeline, placements, invoices and
// sponsor proof pages are private/tokenised and deliberately excluded.
const PUBLIC = [
  ["", 1, "weekly"], ["/media-kit", 0.9, "weekly"], ["/pricing", 0.8, "monthly"],
  ["/audience", 0.7, "weekly"], ["/negotiate", 0.6, "monthly"], ["/utm", 0.6, "monthly"],
];
export default function sitemap() {
  const lastModified = new Date();
  return PUBLIC.map(([path, priority, changeFrequency]) => ({
    url: `${SITE_URL}${path || "/"}`, lastModified, changeFrequency, priority,
  }));
}
