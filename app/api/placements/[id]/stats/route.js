import { NextResponse } from "next/server";
import { loadWorkspace, mutateWorkspace, requireApiUser } from "@/lib/server-data.js";
export const dynamic = "force-dynamic";

export async function POST(req, { params }) {
  const auth = await requireApiUser();
  if (!auth.ok) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  const { db } = await loadWorkspace({ protected: true });
  const existing = db.placements.find((x) => x.id === id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const nums = {};
  for (const f of ["recipients", "opens", "views", "sponsorClicks"]) {
    const v = Number(body[f]);
    if (!Number.isInteger(v) || v < 0) return NextResponse.json({ error: `${f} must be a non-negative whole number` }, { status: 400 });
    nums[f] = v;
  }
  if (nums.opens > nums.recipients && nums.recipients > 0)
    return NextResponse.json({ error: "opens cannot exceed recipients" }, { status: 400 });
  const stats = { ...nums, sourceLabel: String(body.sourceLabel || "Self-reported").slice(0, 120), recordedAt: new Date().toISOString() };
  // Every save is a snapshot in the evidence vault, latest wins on the proof page.
  await mutateWorkspace((db2) => { const x = db2.placements.find((y) => y.id === id);
    Object.assign(x, { stats, statsHistory: [...(x.statsHistory || []), stats] }); return x; });
  return NextResponse.json({ stats });
}
