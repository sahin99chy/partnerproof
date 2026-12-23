import { NextResponse } from "next/server";
import { getPlacement, updatePlacement } from "@/lib/store.js";
import { checkLink } from "@/lib/linkcheck.js";

export async function POST(_req, { params }) {
  const { id } = await params;
  const p = getPlacement(id);
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const linkCheck = await checkLink(p);
  // Append to evidence history, latest stays on linkCheck for the proof page.
  updatePlacement(id, { linkCheck, linkChecks: [...(p.linkChecks || []), linkCheck] });
  return NextResponse.json({ linkCheck });
}
