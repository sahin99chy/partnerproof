import Link from "next/link";
import { loadWorkspace } from "@/lib/server-data.js";
import { sortPlacements } from "@/lib/workspace.js";
import { money, pct } from "@/lib/format.js";
import { benchmarks, pricingHelper } from "@/lib/insights.js";
import PricingHelper from "@/app/components/PricingHelper.js";

import { pageMetadata } from "@/lib/seo.js";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Newsletter sponsor pricing calculator", description: "Price a newsletter sponsor placement from recipients, open rate, click rate and slot position, with a suggested range and the reasoning shown.", path: "/pricing" });

export default async function PricingPage() {
  const { db } = await loadWorkspace({ protected: false, next: "/pricing" });
  const placements = sortPlacements(db);
  const bench = benchmarks(placements);
  const defaults = bench
    ? { recipients: Math.round(bench.recipients), openRate: Math.round(bench.openRate * 10) / 10, clickRate: Math.round(bench.clickRate * 10) / 10, currentPrice: 50 }
    : {};
  const slotRows = ["Dedicated issue", "Top placement", "Mid-issue Spotlight", "Footer placement"].map((slotType) => ({
    slotType,
    result: pricingHelper({
      recipients: defaults.recipients ?? 9400, openRate: defaults.openRate ?? 34,
      clickRate: defaults.clickRate ?? 1.8, slotType, currentPrice: 0,
    }),
  }));
  return (
    <>
      <p className="eyebrow">Pricing helper</p>
      <h1>Stop guessing the rate card.</h1>
      <p className="lede">Most solo operators price from fear: whatever the last sponsor accepted. PartnerProof prices from your audience: recipients, opens, clicks, and slot position, with the reasoning shown so you can defend the number.</p>

      <PricingHelper defaults={defaults} />
      {bench && <p className="small muted">Defaults above come from your {bench.count} measured placements: {Math.round(bench.recipients).toLocaleString()} average recipients, {pct(bench.openRate)} open rate, {pct(bench.clickRate, 2)} click rate. Self-reported stats.</p>}

      <div className="section-head"><h2><span className="no">01</span>Rate card for your audience</h2><span className="small muted">At current averages</span></div>
      <div className="table-wrap"><table>
        <thead><tr><th>Slot</th><th className="num">Expected opens</th><th className="num">Expected clicks</th><th className="num">Suggested range</th><th className="num">Ask</th><th></th></tr></thead>
        <tbody>
          {slotRows.map(({ slotType, result }) => (
            <tr key={slotType}>
              <td><b>{slotType}</b></td>
              <td className="num mono">{result.expectedOpens.toLocaleString()}</td>
              <td className="num mono">~{result.expectedClicks}</td>
              <td className="num mono">${result.suggested.low} to ${result.suggested.high}</td>
              <td className="num mono"><b>${result.suggested.mid}</b></td>
              <td><Link href={`/placements/new?slot=${encodeURIComponent(slotType)}&price=${result.suggested.mid}`}>Book at this price</Link></td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <p className="muted">Underpricing a {money(5000)} slot by $25 across forty issues is $1,000 a year left behind. The helper exists so that number is a choice, not an accident.</p>
    </>
  );
}
