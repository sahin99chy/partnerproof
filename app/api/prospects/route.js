import { NextResponse } from "next/server";
import { listProspects, createProspect, updateProspect } from "@/lib/store.js";
import { STAGES } from "@/lib/v3.js";
export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json({ prospects: listProspects() }); }
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  if (!b.company?.trim() || !b.contactName?.trim()) return NextResponse.json({ error: "Company and contact are required." }, { status: 400 });
  const p = createProspect({ company: b.company.trim(), contactName: b.contactName.trim(), category: b.category || "Tools",
    budgetCents: Math.max(0, Math.round(Number(b.budget || 0) * 100)), audienceFit: Math.min(10, Math.max(1, Number(b.audienceFit || 5))),
    warmIntro: !!b.warmIntro, fitNote: b.fitNote || "" });
  return NextResponse.json({ prospect: p }, { status: 201 });
}
export async function PATCH(req) {
  const b = await req.json().catch(() => ({}));
  if (b.stage && !STAGES.includes(b.stage)) return NextResponse.json({ error: "Unknown stage." }, { status: 400 });
  const p = updateProspect(b.id, { ...(b.stage ? { stage: b.stage } : {}), ...(b.nextAction !== undefined ? { nextAction: b.nextAction } : {}),
    ...(b.nextDate !== undefined ? { nextDate: b.nextDate || null } : {}), ...(b.touch ? { lastTouch: new Date().toISOString().slice(0, 10) } : {}) });
  if (!p) return NextResponse.json({ error: "Prospect not found." }, { status: 404 });
  return NextResponse.json({ prospect: p });
}
