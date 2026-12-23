import { NextResponse } from "next/server";
import { loadWorkspace, requireApiUser } from "@/lib/server-data.js";
import { sortPlacements } from "@/lib/workspace.js";
export const dynamic = "force-dynamic";
import { evidenceReportMarkdown } from "@/lib/report.js";

// Dispute-ready export: Markdown report or raw JSON evidence bundle.
export async function GET(req, { params }) {
  const auth = await requireApiUser();
  if (!auth.ok) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  const { db } = await loadWorkspace({ protected: true });
  const p = db.placements.find((x) => x.id === id);
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const format = new URL(req.url).searchParams.get("format") || "md";
  if (format === "json") {
    const { screenshot, ...rest } = p;
    return new NextResponse(JSON.stringify({ ...rest, screenshot: screenshot ? { ...screenshot, dataUrl: "[omitted from export]" } : null }, null, 2), {
      headers: {
        "content-type": "application/json",
        "content-disposition": `attachment; filename="partnerproof-${p.publicSlug}.json"`,
      },
    });
  }
  if (format !== "md") return NextResponse.json({ error: "format must be md or json" }, { status: 400 });
  return new NextResponse(evidenceReportMarkdown(p), {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "content-disposition": `attachment; filename="partnerproof-${p.publicSlug}.md"`,
    },
  });
}
