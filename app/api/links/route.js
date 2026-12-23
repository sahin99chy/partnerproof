import { NextResponse } from "next/server";
import { loadWorkspace, mutateWorkspace, requireApiUser } from "@/lib/server-data.js";
import { createLinkIn } from "@/lib/workspace.js";
import { buildUtm } from "@/lib/v3.js";
export const dynamic = "force-dynamic";
export async function GET() { const a=await requireApiUser(); if(!a.ok) return NextResponse.json({error:"Sign in required"},{status:401}); const {db}=await loadWorkspace({protected:true}); return NextResponse.json({ links: db.links }); }
export async function POST(req) {
  const auth = await requireApiUser();
  if (!auth.ok) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const utm = buildUtm({ destination: b.destination || "", source: b.source, medium: b.medium, campaign: b.campaign, content: b.content });
  if (!utm.ok) return NextResponse.json({ error: utm.error }, { status: 400 });
  if (!b.code?.trim()) return NextResponse.json({ error: "A short code is required." }, { status: 400 });
  const { result: link } = await mutateWorkspace((db) => createLinkIn(db, { code: b.code, destination: utm.url, sponsor: b.sponsor || "" }));
  return NextResponse.json({ link, trackedPath: `/go/${link.code}` }, { status: 201 });
}
