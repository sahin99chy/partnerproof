import { NextResponse } from "next/server";
import { loadWorkspace, requireApiUser } from "@/lib/server-data.js";
import { sortPlacements } from "@/lib/workspace.js";
export const dynamic = "force-dynamic";
import { renewalDraft, chaseDraft } from "@/lib/renewal.js";

export async function GET(req, { params }) {
  const auth = await requireApiUser();
  if (!auth.ok) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  const { db } = await loadWorkspace({ protected: true });
  const p = db.placements.find((x) => x.id === id);
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const url = new URL(req.url);
  if (url.searchParams.get("kind") === "chase") {
    const step = Number(url.searchParams.get("step") || 0);
    if (!Number.isInteger(step) || step < 0 || step > 4)
      return NextResponse.json({ error: "step must be 0 to 4" }, { status: 400 });
    const { step: stepInfo, body } = chaseDraft(p, step);
    return NextResponse.json({ kind: "chase", step: stepInfo, body });
  }
  const tone = url.searchParams.get("tone") || "warm";
  if (!["short", "warm", "firm", "scarcity"].includes(tone))
    return NextResponse.json({ error: "tone must be short, warm, firm, or scarcity" }, { status: 400 });
  return NextResponse.json({ tone, body: renewalDraft(p, tone, sortPlacements(db)) });
}
