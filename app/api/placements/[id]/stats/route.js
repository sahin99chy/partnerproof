import { NextResponse } from "next/server";
import { getPlacement, updatePlacement } from "@/lib/store.js";

export async function POST(req, { params }) {
  const { id } = await params;
  const existing = getPlacement(id);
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
  updatePlacement(id, { stats, statsHistory: [...(existing.statsHistory || []), stats] });
  return NextResponse.json({ stats });
}
