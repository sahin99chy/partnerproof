import { money } from "@/lib/format.js";
import { loadWorkspace } from "@/lib/server-data.js";
import { sortPlacements } from "@/lib/workspace.js";
import PipelineBoard from "../components/PipelineBoard.js";
import { privateMetadata } from "@/lib/seo.js";
export const dynamic = "force-dynamic";
export const metadata = privateMetadata("Sponsor pipeline CRM", "/pipeline");
export default async function Pipeline() {
  const { db } = await loadWorkspace({ protected: true, next: "/pipeline" });
  const prospects = db.prospects; const settings = db.settings;
  const open = prospects.filter((p) => !["lost", "paid"].includes(p.stage));
  return (<>
    <p className="eyebrow">Sponsor CRM</p>
    <h1>Pipeline, not a spreadsheet graveyard.</h1>
    <p className="lede">{open.length} live sponsors worth {money(open.reduce((a, p) => a + p.budgetCents, 0))} in stated budget. Fit score, last touch, next action, and outreach drafts on every card. Move a stage, log a touch, nothing falls through.</p>
    <p className="small muted">All seven stages on one board, Prospects to Lost. Jump to a stage below; nothing is hidden off-screen.</p>
    <PipelineBoard initial={prospects} settings={settings} />
  </>);
}
