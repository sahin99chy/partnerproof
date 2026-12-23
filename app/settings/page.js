import { getSettings } from "@/lib/store.js";
import { SettingsForm, Onboarding } from "../components/SettingsPanel.js";
import { privateMetadata } from "@/lib/seo.js";
export const dynamic = "force-dynamic";
export const metadata = privateMetadata("Settings", "/settings");
export default function Settings() {
  const settings = getSettings();
  return (<>
    <p className="eyebrow">Settings</p>
    <h1>Your newsletter, your defaults.</h1>
    <p className="lede">Profile, rate card, payment terms and audience notes feed the media kit, outreach drafts, invoices and negotiation floor. Set once, everywhere consistent.</p>
    <div className="grid-main"><SettingsForm settings={settings} /><Onboarding settings={settings} /></div>
  </>);
}
