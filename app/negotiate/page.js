import { NegotiateTool } from "../components/V3Tools.js";
import { loadWorkspace } from "@/lib/server-data.js";
import { sortPlacements } from "@/lib/workspace.js";
import { pageMetadata } from "@/lib/seo.js";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Newsletter sponsor negotiation helper", description: "Counter a low sponsor offer with a walk-away floor, counter options and bundle pricing for newsletter placements.", path: "/negotiate" });
export default async function Negotiate() {
  const { db } = await loadWorkspace({ protected: false, next: "/negotiate" });
  return (<>
    <p className="eyebrow">Negotiation helper</p>
    <h1>They offered less. Now what?</h1>
    <p className="lede">Counter with maths, not feelings: a walk-away floor, three counter options, and bundles that grow the cheque instead of shrinking the rate.</p>
    <NegotiateTool rates={db.settings.rates} />
  </>);
}
