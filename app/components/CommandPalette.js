"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
const ACTIONS = [
  ["Open operations desk", "/dashboard"], ["Sponsor pipeline CRM", "/pipeline"], ["Slot calendar", "/calendar"],
  ["Money and payment chase", "/money"], ["Pricing helper", "/pricing"], ["Negotiation helper", "/negotiate"],
  ["Audience quality", "/audience"], ["Public media kit", "/media-kit"], ["UTM and tracked links", "/utm"],
  ["Settings and onboarding", "/settings"], ["New placement", "/placements/new"],
];
export default function CommandPalette() {
  const [open, setOpen] = useState(false); const [q, setQ] = useState(""); const [idx, setIdx] = useState(0);
  const [placements, setPlacements] = useState([]); const inputRef = useRef(null); const router = useRouter();
  useEffect(() => {
    const onKey = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); } };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { if (open) { setQ(""); setIdx(0); setTimeout(() => inputRef.current?.focus(), 30);
    fetch("/api/placements").then((r) => r.json()).then((d) => setPlacements(d.placements || [])).catch(() => {}); } }, [open ]);
  const items = [...ACTIONS.map(([label, href]) => ({ label, href, kind: "Go" })),
    ...placements.map((p) => ({ label: `${p.sponsorName} - ${p.issueTitle}`, href: `/placements/${p.id}`, kind: "Placement" })),
    ...placements.map((p) => ({ label: `Proof page: ${p.sponsorName}`, href: `/proof/${p.publicSlug}`, kind: "Proof" }))]
    .filter((i) => i.label.toLowerCase().includes(q.toLowerCase())).slice(0, 9);
  const go = (i) => { setOpen(false); router.push(i.href); };
  return (<>
    <button type="button" className="cmdk-btn" onClick={() => setOpen(true)} aria-label="Open command palette">Search <kbd>Ctrl K</kbd></button>
    {open && <div className="cmdk-backdrop" onClick={() => setOpen(false)}>
      <div className="cmdk" role="dialog" aria-label="Command palette" onClick={(e) => e.stopPropagation()}>
        <input ref={inputRef} aria-label="Search actions and placements" placeholder="Jump to a page, sponsor, proof page..."
          value={q} onChange={(e) => { setQ(e.target.value); setIdx(0); }}
          onKeyDown={(e) => { if (e.key === "Escape") setOpen(false);
            if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(items.length - 1, i + 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
            if (e.key === "Enter" && items[idx]) go(items[idx]); }} />
        <ul>{items.map((i, n) => <li key={i.href + i.label}><button type="button" className={n === idx ? "active" : ""}
          onMouseEnter={() => setIdx(n)} onClick={() => go(i)}><span className="mono small muted">{i.kind}</span> {i.label}</button></li>)}
          {!items.length && <li className="cmdk-empty">Nothing matches. Try a sponsor name or “money”.</li>}</ul>
      </div></div>}
  </>);
}
