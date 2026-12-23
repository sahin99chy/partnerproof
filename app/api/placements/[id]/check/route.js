import { NextResponse } from "next/server";
import { loadWorkspace, mutateWorkspace, requireApiUser } from "@/lib/server-data.js";
export const dynamic = "force-dynamic";
import { checkLink } from "@/lib/linkcheck.js";

export async function POST(_req, { params }) {
  const auth = await requireApiUser();
  if (!auth.ok) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  const { db } = await loadWorkspace({ protected: true });
  const p = db.placements.find((x) => x.id === id);
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const linkCheck = await checkLink(p);
  // Append to evidence history, latest stays on linkCheck for the proof page.
  await mutateWorkspace((db2) => { const x = db2.placements.find((y) => y.id === id);
    Object.assign(x, { linkCheck, linkChecks: [...(x.linkChecks || []), linkCheck] }); return x; });
  return NextResponse.json({ linkCheck });
}
