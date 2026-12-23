const fallback = "http://localhost:3210";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || fallback).replace(/\/$/, "");
export const SITE_NAME = "PartnerProof";
export const DEFAULT_DESCRIPTION = "PartnerProof is the sponsor operations desk for solo newsletter operators: slot inventory, deliverables, verified proof pages, invoices, payment chase, pricing and renewal tools.";

export function pageMetadata({ title, description = DEFAULT_DESCRIPTION, path = "/", index = true, type = "website" }) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — Sponsor operations desk for newsletter operators`;
  return {
    title: fullTitle,
    description,
    alternates: { canonical: path },
    robots: index
      ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } }
      : { index: false, follow: false, googleBot: { index: false, follow: false, noimageindex: true } },
    openGraph: {
      title: fullTitle, description, url: path, siteName: SITE_NAME, type,
      images: [{ url: "/logo/partnerproof-og.svg", width: 1200, height: 630, alt: "PartnerProof — sponsor placement proof, verified" }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: ["/logo/partnerproof-og.svg"] },
  };
}
export const privateMetadata = (title, path) => pageMetadata({
  title, path, index: false,
  description: "Private PartnerProof operator workspace. This page is not intended for search indexing.",
});
