import { NextResponse } from "next/server";
import { loadWorkspace, mutateWorkspace, requireApiUser } from "@/lib/server-data.js";
export const dynamic = "force-dynamic";
export async function GET() { const a=await requireApiUser(); if(!a.ok) return NextResponse.json({error:"Sign in required"},{status:401}); const {db}=await loadWorkspace({protected:true}); return NextResponse.json({ settings: db.settings }); }
export async function PATCH(req) {
  const auth = await requireApiUser();
  if (!auth.ok) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const patch = {};
  for (const k of ["newsletterName","operatorName","tagline","cadence","paymentTerms","segmentNotes"]) if (typeof b[k] === "string") patch[k] = b[k].slice(0, 600);
  if (b.subscribers !== undefined) patch.subscribers = Math.max(0, Math.round(Number(b.subscribers) || 0));
  if (b.avgOpenRate !== undefined) patch.avgOpenRate = Math.min(100, Math.max(0, Number(b.avgOpenRate) || 0));
  if (b.rates) { patch.rates = {}; for (const k of ["dedicated","top","spotlight","footer"]) if (b.rates[k] !== undefined) patch.rates[k] = Math.max(0, Math.round(Number(b.rates[k]) * 100)); }
  if (b.onboarding) patch.onboarding = b.onboarding;
  const { result } = await mutateWorkspace((db) => { db.settings = { ...db.settings, ...patch, rates: { ...db.settings.rates, ...(patch.rates || {}) }, onboarding: { ...db.settings.onboarding, ...(patch.onboarding || {}) } }; return db.settings; });
  return NextResponse.json({ settings: result });
}
