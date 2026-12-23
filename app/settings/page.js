import { SettingsForm, Onboarding } from "../components/SettingsPanel.js";
import { loadWorkspace } from "@/lib/server-data.js";
import { sortPlacements } from "@/lib/workspace.js";
import { privateMetadata } from "@/lib/seo.js";
export const dynamic = "force-dynamic";
export const metadata = privateMetadata("Settings", "/settings");
export default async function Settings() {
  const { db } = await loadWorkspace({ protected: true, next: "/settings" });
  const settings = db.settings;
  return (<>
    <p className="eyebrow">Settings</p>
    <h1>Your newsletter, your defaults.</h1>
    <p className="lede">Profile, rate card, payment terms and audience notes feed the media kit, outreach drafts, invoices and negotiation floor. Set once, everywhere consistent.</p>
    <div className="grid-main"><SettingsForm settings={settings} /><Onboarding settings={settings} /></div>
  </>);
}
