// End-to-end control test against a running local server (npm run start).
// Covers every v2 control: nav, calendar booking, money chase, pricing,
// search/filter/sort, deliverables, evidence, drafts, export, mobile.
import { chromium } from "playwright-core";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const base = process.env.BASE_URL || "http://localhost:3210";
const exe = process.env.CHROME_PATH || path.join(os.homedir(), ".cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell");
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " - " + detail : ""}`); };
const bodyHas = async (page, text) => (await page.locator("body").innerText()).includes(text);

const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error" && !/status of (400|404)/.test(m.text())) errors.push(m.text()); });

async function noOverflow(p, label) {
  const w = await p.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
  check(`no horizontal overflow: ${label}`, w.scroll <= w.inner + 1, `scrollWidth=${w.scroll} inner=${w.inner}`);
}
async function pipelineFits(p, label) {
  const r = await p.evaluate(() => {
    const cols = [...document.querySelectorAll(".pipe-col")];
    const cards = [...document.querySelectorAll(".pipe-card")];
    const outside = [...cols, ...cards].filter((el) => { const b = el.getBoundingClientRect(); return b.left < -1 || b.right > window.innerWidth + 1; });
    return { stages: cols.length, cards: cards.length, outside: outside.length,
      labels: cols.map((c) => c.querySelector("h2")?.innerText) };
  });
  check(`pipeline all 7 stages fit: ${label}`, r.stages === 7 && r.outside === 0, JSON.stringify(r));
}

// Landing v2
await page.goto(base + "/");
check("landing headline", await bodyHas(page, "The placement ran"));
check("logo lockup in header", await page.locator("header .logo-lockup svg.logo-mark").count() === 1);
check("FAQ section visible", await bodyHas(page, "What does a sponsor proof page verify?"));
const seoHome = await page.evaluate(() => ({
  title: document.title,
  desc: document.querySelector('meta[name="description"]')?.content || "",
  canonical: document.querySelector('link[rel="canonical"]')?.href || "",
  og: document.querySelector('meta[property="og:image"]')?.content || "",
  twitter: document.querySelector('meta[name="twitter:card"]')?.content || "",
  robots: document.querySelector('meta[name="robots"]')?.content || "",
  jsonld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((x) => x.textContent).join(" "),
  favicon: document.querySelector('link[rel="icon"]')?.href || "",
}));
check("SEO home meta/canonical/OG/Twitter", /PartnerProof/.test(seoHome.title) && seoHome.desc.length > 80 && seoHome.canonical.endsWith("/") && seoHome.og.includes("partnerproof-og.svg") && seoHome.twitter === "summary_large_image" && /index/.test(seoHome.robots), JSON.stringify(seoHome).slice(0, 240));
check("SEO structured data SoftwareApplication+FAQ", seoHome.jsonld.includes("SoftwareApplication") && seoHome.jsonld.includes("FAQPage"));
check("favicon is PartnerProof SVG", seoHome.favicon.includes("favicon.svg"));
const seoFiles = await page.evaluate(async () => {
  const robots = await (await fetch("/robots.txt")).text();
  const sitemap = await (await fetch("/sitemap.xml")).text();
  const manifest = await (await fetch("/manifest.webmanifest")).json();
  return { robots, sitemap, manifestName: manifest.name };
});
check("robots.txt private paths + sitemap", seoFiles.robots.includes("Disallow: /pipeline") && seoFiles.robots.includes("Disallow: /proof/") && seoFiles.robots.includes("sitemap.xml"));
check("sitemap public only", seoFiles.sitemap.includes("/media-kit") && seoFiles.sitemap.includes("/pricing") && !seoFiles.sitemap.includes("/pipeline") && !seoFiles.sitemap.includes("/proof/"));
check("manifest names PartnerProof", /PartnerProof/.test(seoFiles.manifestName));
check("landing pain list + conflict", await bodyHas(page, "Double-booked slot"));
await noOverflow(page, "landing desktop");
await page.screenshot({ path: "docs/screenshots/landing-desktop.png" });

// Nav: Desk
await page.getByRole("link", { name: "Desk", exact: true }).click();
await page.waitForURL(/\/dashboard/);
check("desk money ledger", /collected/i.test(await page.locator("body").innerText()));
check("desk conflict alert", await bodyHas(page, "Slot conflict"));
check("desk needs attention", await bodyHas(page, "Needs attention"));
check("desk benchmarks", await bodyHas(page, "Performance vs your own history"));
await noOverflow(page, "dashboard desktop");
await page.screenshot({ path: "docs/screenshots/dashboard-desktop.png" });

// Search / filter / sort
await page.getByLabel("Search sponsor or issue").fill("Fernway");
await page.waitForFunction(() => document.body.innerText.includes("1 of 7 placements shown"));
check("search filters placements", true);
await page.getByLabel("Search sponsor or issue").fill("zzzz-nothing");
await page.waitForFunction(() => document.body.innerText.includes("No placements match"));
check("empty state shows", true);
await page.getByRole("button", { name: "Clear filters" }).click();
await page.waitForFunction(() => document.body.innerText.includes("7 of 7 placements shown"));
check("clear filters restores", true);
await page.getByLabel("Payment", { exact: true }).selectOption("overdue");
await page.waitForFunction(() => document.body.innerText.includes("1 of 7 placements shown"));
check("payment filter", true);
await page.getByLabel("Payment", { exact: true }).selectOption("all");
await page.getByLabel("Slot", { exact: true }).selectOption("Footer placement");
await page.waitForFunction(() => document.body.innerText.includes("2 of 7 placements shown"));
check("slot filter", true);
await page.getByLabel("Slot", { exact: true }).selectOption("all");
await page.getByLabel("Sort by").selectOption("price-desc");
await page.waitForFunction(() => document.querySelector("tbody tr")?.innerText.includes("Harbor"));
check("sort by price", true);

// Calendar + prefilled booking
await page.getByRole("link", { name: "Calendar", exact: true }).click();
await page.waitForURL(/\/calendar/);
check("calendar conflict flagged", await bodyHas(page, "Double-booked"));
check("calendar upcoming + follow-ups", (await bodyHas(page, "Upcoming publishes")) && (await bodyHas(page, "Follow-up diary")));
await noOverflow(page, "calendar desktop");
await page.screenshot({ path: "docs/screenshots/calendar-desktop.png" });
await page.getByRole("link", { name: "Available, book it" }).first().click();
await page.waitForURL(/\/placements\/new\?/);
check("calendar slot prefills booking form", await bodyHas(page, "Prefilled from the inventory calendar"));

// Create placement via form (prefilled slot/date kept)
await page.getByLabel("Sponsor name").fill("E2E Sponsor");
await page.getByLabel("Sponsor contact").fill("E2E Contact");
await page.getByLabel("Issue title").fill("E2E issue");
await page.getByLabel("Price", { exact: true }).fill("75");
await page.getByLabel("Live issue URL").fill("https://example.com/");
await page.getByLabel("Sponsor destination URL (with UTM)").fill("https://example.com/?utm_source=newsletter");
await page.getByLabel("Placement state").selectOption("published");
await page.getByLabel("Payment due date").fill("2026-12-30");
await page.getByLabel("Next follow-up date").fill("2026-12-27");
await page.getByRole("button", { name: "Create placement" }).click();
await page.waitForURL(/\/placements\/p-/);
check("create placement form", (await page.locator("h1").innerText()).includes("E2E Sponsor"));
const detailUrl = page.url();

// Newly created placement proof is public immediately (fresh signed-out context)
const proofHref = await page.getByRole("link", { name: "Public proof page" }).getAttribute("href");
const publicCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const publicPage = await publicCtx.newPage();
const proofResp = await publicPage.goto(base + proofHref);
check("create -> public proof signed out 200", proofResp.status() === 200 && (await publicPage.locator("body").innerText()).includes("E2E Sponsor"), proofHref);
// Booked/future placement proof also public with honest not-published state
const booked = await page.evaluate(async () => {
  const r = await fetch("/api/placements", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sponsorName: "Booked Sponsor", issueTitle: "Future issue", slotType: "Mid placement", publishDate: "2027-02-01", status: "booked", price: 50, liveUrl: "https://example.com/future", destinationUrl: "https://example.com/booked", paymentStatus: "unpaid" }) });
  return { status: r.status, body: await r.json() };
});
const bookedResp = await publicPage.goto(base + "/proof/" + booked.body.placement.publicSlug);
const bookedText = await publicPage.locator("body").innerText();
check("booked placement public proof honest state", booked.status === 201 && bookedResp.status() === 200 && bookedText.includes("not published yet"), booked.body.placement.publicSlug);
await publicCtx.close();
check("header auth state present (demo locally, server session in production)", await page.locator("header .auth-status, header .ghost-cta, header .small.muted").count() >= 1);

// Deliverables toggle
await page.getByLabel(/Sponsor copy received/).click();
await page.waitForFunction(() => document.body.innerText.includes("marked done"));
check("deliverable toggle saves", true);
await page.getByLabel(/Invoice sent/).click();
await page.waitForFunction(() => document.body.innerText.includes("Invoice sent marked done"));
check("invoice deliverable syncs payment state", await bodyHas(page, "Invoice sent"));

// Deal facts save
await page.getByLabel("Operator notes (never public)").fill("E2E note");
await page.getByRole("button", { name: "Save details" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Placement details saved"));
check("deal facts save", true);

// Copy proof link + explicit public proof sync + link check history
await page.getByRole("button", { name: "Copy proof link" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Proof link copied"));
check("copy proof link", true);
check("public proof status shown on detail load", await bodyHas(page, "Public proof status:"));
await page.getByRole("button", { name: "Sync public proof" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Public proof synced and verified"));
check("sync public proof button verifies", await bodyHas(page, "synced and verified signed out"));
await page.getByRole("button", { name: "Run link check" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Link check recorded"), null, { timeout: 15000 });
await page.waitForFunction(() => document.body.innerText.includes("1 check in history"));
check("run link check + history", await bodyHas(page, "status 200"));

// Stats snapshot + performance + pricing verdict
await page.locator("#f-recipients").fill("9400");
await page.locator("#f-opens").fill("3200");
await page.locator("#f-views").fill("3900");
await page.locator("#f-sponsorClicks").fill("64");
await page.getByRole("button", { name: "Save stats snapshot" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Stats snapshot recorded"));
check("stats snapshot save", true);
await page.waitForFunction(() => /cost per click/i.test(document.body.innerText) && document.body.innerText.includes("Sponsor ROI estimate"));
check("performance intelligence", true);
check("pricing verdict on detail", await bodyHas(page, "Suggested for this audience"));
await page.getByLabel(/Assumed value per sponsor click/).fill("5");
check("ROI slider responds", await bodyHas(page, "$5"));

// Payment state save
await page.getByLabel("Status", { exact: true }).selectOption("paid");
await page.getByRole("button", { name: "Save payment state" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Payment state updated"));
check("payment state save", true);

// Chase + renewal drafts, every tone
for (const label of ["Friendly reminder", "Due today", "First chase", "Firm chase", "Final notice"]) {
  await page.getByRole("button", { name: new RegExp(label) }).click();
  await page.waitForFunction(() => document.querySelector("pre.draft")?.innerText.includes("E2E Sponsor"));
  check(`chase draft: ${label}`, true);
}
check("renewal signal panel", /renewal signal/i.test(await page.locator("body").innerText()));
for (const tone of ["Short", "Warm", "Scarcity", "Firm payment"]) {
  await page.getByRole("button", { name: `${tone} draft` }).click();
  await page.waitForFunction(() => document.querySelector("pre.draft")?.innerText.includes("E2E Sponsor"));
  check(`${tone.toLowerCase()} renewal draft`, true);
}
await page.getByRole("button", { name: "Copy draft" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Draft copied"));
check("copy draft", true);

// Screenshot upload valid + oversize
const png = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c6360000000020001e221bc330000000049454e44ae426082", "hex");
const tmpPng = path.join(os.tmpdir(), "pp-e2e.png"); fs.writeFileSync(tmpPng, png);
await page.getByLabel("Upload screenshot").setInputFiles(tmpPng);
await page.waitForFunction(() => document.body.innerText.includes("Screenshot attached"));
check("screenshot upload", true);
const big = path.join(os.tmpdir(), "pp-big.png"); fs.writeFileSync(big, Buffer.concat([png, Buffer.alloc(600000)]));
await page.getByLabel("Upload screenshot").setInputFiles(big);
await page.waitForFunction(() => document.body.innerText.includes("500 KB or smaller"));
check("oversize screenshot rejected in UI", true);
check("evidence timeline populated", await bodyHas(page, "Timeline"));
await noOverflow(page, "detail desktop");
await page.screenshot({ path: "docs/screenshots/detail-desktop.png" });

// Export downloads (md + json) via API, content checked
const exportsCheck = await page.evaluate(async (url) => {
  const id = url.split("/placements/")[1];
  const md = await (await fetch(`/api/placements/${id}/export?format=md`)).text();
  const json = await (await fetch(`/api/placements/${id}/export?format=json`)).json();
  const bad = await fetch(`/api/placements/${id}/export?format=pdf`);
  return { mdOk: md.includes("evidence report") && md.includes("SHA-256"), jsonOk: json.sponsorName === "E2E Sponsor", badStatus: bad.status };
}, detailUrl);
check("export markdown report", exportsCheck.mdOk);
check("export json evidence", exportsCheck.jsonOk);
check("export bad format 400", exportsCheck.badStatus === 400);

// Print report page
await page.goto(detailUrl + "/report");
check("print report page", /evidence report/i.test(await page.locator("body").innerText()) && (await bodyHas(page, "Evidence timeline")));
await noOverflow(page, "report desktop");

// Money page + chase panel
await page.getByRole("link", { name: "Money", exact: true }).click();
await page.waitForURL(/\/money/);
check("money aging + forecast", (await bodyHas(page, "Aging")) && (await bodyHas(page, "Forecast")));
await page.getByLabel("Sponsor to chase").selectOption({ label: /Fernway/ }).catch(async () => {
  const value = await page.evaluate(() => [...document.querySelectorAll("#chase-sponsor option")].find((o) => o.textContent.includes("Fernway"))?.value);
  await page.getByLabel("Sponsor to chase").selectOption(value);
});
await page.getByRole("button", { name: /Firm chase/ }).click();
await page.waitForFunction(() => document.querySelector("pre.draft")?.innerText.includes("Fernway"));
check("money chase panel draft", true);
await page.getByRole("button", { name: "Copy chase draft" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Chase draft copied"));
check("copy chase draft", true);
await noOverflow(page, "money desktop");
await page.screenshot({ path: "docs/screenshots/money-desktop.png" });

// Pricing page + helper interaction + book-at-price prefill
await page.getByRole("link", { name: "Pricing", exact: true }).click();
await page.waitForURL(/\/pricing/);
check("pricing rate card", await bodyHas(page, "Rate card for your audience"));
await page.getByLabel("Recipients").fill("20000");
await page.waitForFunction(() => /suggested floor/i.test(document.body.innerText));
check("pricing helper recalculates", await bodyHas(page, "Expected result"));
await page.getByLabel("Slot type").selectOption("Dedicated issue");
await page.getByLabel("Current price $").fill("50");
await page.waitForFunction(() => /priced under|fairly priced|priced over/i.test(document.body.innerText));
check("pricing verdict updates", true);
await page.getByRole("link", { name: "Book at this price" }).first().click();
await page.waitForURL(/\/placements\/new\?/);
check("book at this price prefills", await bodyHas(page, "Prefilled from the pricing helper"));
await page.goto(base + "/pricing");
await noOverflow(page, "pricing desktop");
await page.screenshot({ path: "docs/screenshots/pricing-desktop.png" });

// Premium proof page
await page.goto(base + "/proof/northwind-quiet-tools-demo");
check("proof executive summary", /executive summary/i.test(await page.locator("body").innerText()));
check("proof verified stamp + checks", /link verified/i.test(await page.locator("body").innerText()) && (await bodyHas(page, "Verified checks")));
check("proof deliverables + next slot CTA", (await bodyHas(page, "Deliverables completed")) && (await bodyHas(page, "Next placement")));
await page.getByRole("button", { name: "Copy booking reply" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Copied"));
check("proof booking reply copy", true);
check("proof page noindex + logo", /noindex/.test(await page.evaluate(() => document.querySelector('meta[name="robots"]')?.content || "")) && await page.locator("main .logo-lockup").count() >= 1);
await noOverflow(page, "proof desktop");
await page.evaluate(() => window.scrollTo(0, 0));
await page.screenshot({ path: "docs/screenshots/proof-desktop.png" });

// Error states
const notFound = await page.goto(base + "/proof/does-not-exist");
check("unknown proof slug 404", notFound.status() === 404);
const badApi = await page.evaluate(async () => {
  const r = await fetch("/api/placements", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sponsorName: "x" }) });
  const badTone = await fetch("/api/placements/demo-northwind/renewal?tone=nope");
  const badStep = await fetch("/api/placements/demo-northwind/renewal?kind=chase&step=9");
  return { create: r.status, tone: badTone.status, step: badStep.status };
});
check("invalid create rejected 400", badApi.create === 400);
check("invalid tone/step rejected 400", badApi.tone === 400 && badApi.step === 400);


// ===== v3: pipeline, media kit, invoice, utm, negotiate, audience, settings, palette =====
await page.goto(base + "/pipeline");
check("pipeline stages + fit", (await bodyHas(page, "Negotiating")) && (await bodyHas(page, "Loopwire")));
await noOverflow(page, "pipeline desktop");
await pipelineFits(page, "desktop 1280");
check("pipeline private noindex", /noindex/.test(await page.evaluate(() => document.querySelector('meta[name="robots"]')?.content || "")));
await page.screenshot({ path: "docs/screenshots/pipeline-desktop.png", fullPage: true });
await page.getByLabel("Stage for Quietmetrics").selectOption("contacted");
await page.waitForFunction(() => document.body.innerText.includes("Contacted"));
check("pipeline stage move", true);
await page.getByRole("button", { name: "Outreach draft" }).first().click();
await page.waitForFunction(() => document.body.innerText.includes("proof page"));
check("outreach drafts show", true);
await page.getByRole("button", { name: "Copy first" }).first().click();
await page.waitForFunction(() => document.body.innerText.includes("Copied"));
check("outreach copy", true);
await page.getByLabel("Company", { exact: true }).fill("E2E Prospect Co");
await page.getByLabel("Contact name").fill("E2E Person");
await page.getByRole("button", { name: "Add prospect" }).click();
await page.waitForFunction(() => document.body.innerText.includes("E2E Prospect Co added"));
check("add prospect", true);

await page.goto(base + "/media-kit");
check("media kit indexable + logo", /index/.test(await page.evaluate(() => document.querySelector('meta[name="robots"]')?.content || "")) && await page.locator("main .logo-lockup").count() >= 1);
check("media kit rate card + proof wall", (await bodyHas(page, "Rate card")) && (await bodyHas(page, "Sponsors who got proof")));
await noOverflow(page, "media-kit desktop");
await page.screenshot({ path: "docs/screenshots/media-kit-desktop.png" });
await page.getByLabel("Company", { exact: true }).fill("E2E Buyer");
await page.getByLabel("Your name").fill("E2E Buyer Person");
await page.getByLabel("Work email").fill("not-an-email");
await page.getByRole("button", { name: "Reserve interest" }).click();
await page.waitForFunction(() => document.body.innerText.includes("valid email"));
check("reserve validation error", true);
await page.getByLabel("Work email").fill("buyer@example.com");
await page.getByRole("button", { name: "Reserve interest" }).click();
await page.waitForFunction(() => /Reserved\.|waitlist/.test(document.body.innerText));
check("reserve slot works", true);

await page.goto(base + "/placements/demo-fernway/invoice");
check("invoice logo", await page.locator(".invoice-sheet .logo-lockup").count() === 1);
check("invoice number + terms", (await bodyHas(page, "PP-20261212-")) && (await bodyHas(page, "Net 7")));
await page.getByRole("button", { name: "Copy payment request" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Copied"));
check("invoice payment request copy", true);
await noOverflow(page, "invoice desktop");
await page.screenshot({ path: "docs/screenshots/invoice-desktop.png" });

await page.goto(base + "/placements/demo-northwind");
await page.waitForFunction(() => document.body.innerText.includes("Contract and terms"));
check("terms checklist shows", await bodyHas(page, "Category exclusivity"));
await page.getByLabel(/Payment terms/).check();
await page.waitForFunction(() => document.body.innerText.includes("Terms checklist saved"));
check("terms toggle persists", true);
await page.getByRole("button", { name: "Copy agreement summary" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Copied"));
check("agreement summary copy", true);

await page.goto(base + "/utm");
await page.getByLabel("Short code").fill("e2e-link");
await page.getByLabel("Campaign").fill("e2e campaign");
await page.waitForFunction(() => document.body.innerText.includes("utm_campaign=e2e-campaign"));
check("utm preview builds", true);
await page.getByRole("button", { name: "Create tracked link" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Tracked link ready: /go/e2e-link"));
check("tracked link created", true);
const goRes = (await fetch(base + "/go/e2e-link", { redirect: "manual" })).status;
check("tracked redirect records click", [200, 302, 307].includes(goRes), String(goRes));
await page.reload();
await page.waitForFunction(() => document.body.innerText.includes("/go/e2e-link"));
check("click log shows link", true);
await noOverflow(page, "utm desktop");
await page.screenshot({ path: "docs/screenshots/utm-desktop.png" });

await page.goto(base + "/negotiate");
check("negotiation verdict + bundles", (await bodyHas(page, "Walk-away floor")) && (await bodyHas(page, "Package bundles")));
await page.getByLabel("Sponsor offer $").fill("20");
await page.waitForFunction(() => document.body.innerText.includes("Walk-away zone"));
check("negotiation walk-away verdict", true);
await page.getByLabel("Sponsor offer $").fill("50");
await page.waitForFunction(() => document.body.innerText.includes("Accept. Offer meets"));
check("negotiation accept verdict", true);
await page.getByRole("button", { name: "Copy counter reply" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Copied"));
check("counter reply copy", true);
await noOverflow(page, "negotiate desktop");
await page.screenshot({ path: "docs/screenshots/negotiate-desktop.png" });

await page.goto(base + "/audience");
check("audience trend + best slot", (await bodyHas(page, "Growth and engagement trend")) && (await bodyHas(page, "Segment notes")));
await noOverflow(page, "audience desktop");
await page.screenshot({ path: "docs/screenshots/audience-desktop.png" });

await page.goto(base + "/settings");
check("settings + onboarding", (await bodyHas(page, "Rate card $")) && (await bodyHas(page, "Getting started")));
await page.getByLabel("Media kit shared").check();
await page.getByRole("button", { name: "Save settings" }).click();
await page.waitForFunction(() => document.body.innerText.includes("Settings saved"));
check("settings save + onboarding toggle", true);
await noOverflow(page, "settings desktop");
await page.screenshot({ path: "docs/screenshots/settings-desktop.png" });

// Command palette: keyboard open, search, enter
await page.keyboard.press("Control+k");
await page.waitForFunction(() => !!document.querySelector(".cmdk input"));
await page.getByLabel("Search actions and placements").fill("pipeline");
await page.keyboard.press("Enter");
await page.waitForURL(/\/pipeline/);
check("command palette keyboard jump", true);
await page.getByRole("button", { name: "Open command palette" }).click();
await page.getByLabel("Search actions and placements").fill("zzzz");
await page.waitForFunction(() => document.body.innerText.includes("Nothing matches"));
await page.keyboard.press("Escape");
check("command palette empty + escape", true);

// Mobile: every main page, overflow + nav + screenshots
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
const mp = await mobile.newPage();
for (const [label, url] of [["landing", "/"], ["dashboard", "/dashboard"], ["calendar", "/calendar"], ["money", "/money"], ["pricing", "/pricing"], ["new", "/placements/new"], ["proof", "/proof/northwind-quiet-tools-demo"], ["detail", "/placements/demo-northwind"], ["report", "/placements/demo-northwind/report"], ["pipeline", "/pipeline"], ["media-kit", "/media-kit"], ["audience", "/audience"], ["negotiate", "/negotiate"], ["utm", "/utm"], ["settings", "/settings"], ["invoice", "/placements/demo-fernway/invoice"]]) {
  await mp.goto(base + url);
  await noOverflow(mp, `${label} mobile`);
}
await mp.goto(base + "/");
await mp.screenshot({ path: "docs/screenshots/landing-mobile.png" });
await mp.getByRole("link", { name: "New placement" }).click();
await mp.waitForURL(/\/placements\/new/);
check("mobile nav to new placement", true);
await mp.screenshot({ path: "docs/screenshots/new-placement-mobile.png" });
await mp.goto(base + "/dashboard");
await mp.screenshot({ path: "docs/screenshots/dashboard-mobile.png" });
await mp.goto(base + "/pipeline"); await pipelineFits(mp, "mobile 390"); await mp.screenshot({ path: "docs/screenshots/pipeline-mobile.png", fullPage: true });
await mp.goto(base + "/media-kit"); await mp.screenshot({ path: "docs/screenshots/media-kit-mobile.png" });
await mp.goto(base + "/proof/northwind-quiet-tools-demo");
await mp.screenshot({ path: "docs/screenshots/proof-mobile.png" });
await mp.goto(base + "/placements/demo-fernway");
await mp.waitForFunction(() => document.querySelector("h1")?.innerText.includes("Fernway"));
await mp.screenshot({ path: "docs/screenshots/detail-mobile.png" });

check("no page/console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
