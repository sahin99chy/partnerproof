import "@fontsource-variable/fraunces";
import "@fontsource-variable/public-sans";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./globals.css";
import Link from "next/link";
import CommandPalette from "./components/CommandPalette.js";
import AuthStatus from "./components/AuthStatus.js";
import Logo from "./components/Logo.js";
import { SITE_URL, SITE_NAME, DEFAULT_DESCRIPTION, pageMetadata } from "@/lib/seo.js";
import { getSession, backendConfigured } from "@/lib/server-data.js";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  ...pageMetadata({ path: "/" }),
  applicationName: SITE_NAME,
  authors: [{ name: "Sahin" }],
  creator: "Sahin",
  publisher: SITE_NAME,
  category: "business",
  keywords: ["newsletter sponsorship", "sponsor proof page", "newsletter media kit", "sponsor pricing calculator", "newsletter CRM", "sponsor invoice", "placement verification"],
  icons: {
    icon: [{ url: "/logo/favicon.svg", type: "image/svg+xml" }],
    shortcut: ["/logo/favicon.svg"],
    apple: [{ url: "/logo/favicon.svg", type: "image/svg+xml" }],
  },
  manifest: "/manifest.webmanifest",
  formatDetection: { telephone: false },
};
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

const NAV = [["Desk", "/dashboard"], ["Pipeline", "/pipeline"], ["Calendar", "/calendar"], ["Money", "/money"],
  ["Pricing", "/pricing"], ["Audience", "/audience"], ["Media kit", "/media-kit"]];

export default async function RootLayout({ children }) {
  const session = await getSession();
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <header className="topbar">
          <div className="topbar-inner">
            <Link href="/" className="brand" aria-label="PartnerProof home"><Logo /></Link>
            <div className="topbar-actions">
              <CommandPalette />
              <AuthStatus initialEmail={session?.user?.email || null} backendConfigured={backendConfigured()} />
              <Link href="/placements/new" className="nav-cta">New placement</Link>
            </div>
          </div>
          <nav className="main-nav" aria-label="Main">
            {NAV.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
            <Link href="/negotiate">Negotiate</Link>
            <Link href="/utm">Tracked links</Link>
            <Link href="/settings">Settings</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="footer">
          <span className="footer-brand"><Logo compact markSize={28} /><span>Built fresh for the AWS Amplify Your Ideas Competition.</span></span>
          <nav aria-label="Footer" style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <Link href="/media-kit">Media kit</Link><Link href="/pricing">Sponsor pricing</Link>
            <Link href="/audience">Audience quality</Link><Link href="/negotiate">Negotiation helper</Link>
          </nav>
          <span>Demo data is fictional. Stats are labelled self-reported.</span>
          <span>Press Ctrl K anywhere to jump.</span>
        </footer>
      </body>
    </html>
  );
}
