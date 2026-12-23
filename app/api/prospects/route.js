import { NextResponse } from "next/server";
import { loadWorkspace, mutateWorkspace, requireApiUser } from "@/lib/server-data.js";
import { createProspectIn } from "@/lib/workspace.js";
import { STAGES } from "@/lib/v3.js";
export const dynamic = "force-dynamic";
export async function GET() { const a=await requireApiUser(); if(!a.ok) return NextResponse.json({error:"Sign in required"},{status:401}); const {db}=await loadWorkspace({protected:true}); return NextResponse.json({ prospects: db.prospects }); }
export async function POST(req) {
  const auth = await requireApiUser();
  if (!auth.ok) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (!b.company?.trim() || !b.contactName?.trim()) return NextResponse.json({ error: "Company and contact are required." }, { status: 400 });
  const { result: p } = await mutateWorkspace((db) => createProspectIn(db, { company: b.company.trim(), contactName: b.contactName.trim(), category: b.category || "Tools",
    budgetCents: Math.max(0, Math.round(Number(b.budget || 0) * 100)), audienceFit: Math.min(10, Math.max(1, Number(b.audienceFit || 5))),
    warmIntro: !!b.warmIntro, fitNote: b.fitNote || "" }));
  return NextResponse.json({ prospect: p }, { status: 201 });
}
export async function PATCH(req) {
  const auth = await requireApiUser();
  if (!auth.ok) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (b.stage && !STAGES.includes(b.stage)) return NextResponse.json({ error: "Unknown stage." }, { status: 400 });
  const { result: p } = await mutateWorkspace((db) => { const x = db.prospects.find((y) => y.id === b.id); if (!x) return null;
    Object.assign(x, { ...(b.stage ? { stage: b.stage } : {}), ...(b.nextAction !== undefined ? { nextAction: b.nextAction } : {}),
    ...(b.nextDate !== undefined ? { nextDate: b.nextDate || null } : {}), ...(b.touch ? { lastTouch: new Date().toISOString().slice(0, 10) } : {}) }); return x; });
  if (!p) return NextResponse.json({ error: "Prospect not found." }, { status: 404 });
  return NextResponse.json({ prospect: p });
}
