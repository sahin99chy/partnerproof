import { UtmTool } from "../components/V3Tools.js";
import { loadWorkspace } from "@/lib/server-data.js";
import { sortPlacements } from "@/lib/workspace.js";
import { pageMetadata } from "@/lib/seo.js";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "UTM builder and tracked sponsor links", description: "Build clean UTM destination URLs and short tracked links for newsletter sponsor placements, with a local click log for the proof page.", path: "/utm" });
export default async function Utm() {
  const { db } = await loadWorkspace({ protected: true, next: "/utm" });
  return (<>
    <p className="eyebrow">UTM builder + tracked links</p>
    <h1>Every sponsor click, counted.</h1>
    <p className="lede">Build a clean UTM destination, wrap it in a short tracked link, and keep a local click log you can show on the proof page. No third-party tracker, no cookie banner.</p>
    <UtmTool initialLinks={db.links} />
  </>);
}
