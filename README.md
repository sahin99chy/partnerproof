# PartnerProof

PartnerProof is the sponsor operations desk for solo newsletter operators:
slot inventory that cannot double-book, deliverables that cannot quietly
slip, evidence a sponsor can verify, a payment chase that writes itself,
and pricing maths before you quote.

Built fresh for the AWS Amplify Your Ideas Competition, Commercial Potential
category. Demo data is fictional (seven placements telling one operator
story: paid wins, an overdue footer, booked future slots, one deliberate
slot conflict). Opens and clicks are labelled self-reported everywhere,
never presented as independently verified.

## What it does

- **Operations desk** (`/dashboard`): money ledger, conflict alert, ranked
  risk flags, follow-up diary, performance benchmarks against your own
  placements, search/filter/sort with empty states.
- **Inventory calendar** (`/calendar`): six weeks, four slots per issue,
  booked/available/conflicted at a glance. Open slots link into a prefilled
  booking form. Upcoming publishes and follow-up diary included.
- **Deliverables checklist**: copy, banner, UTM link, publish, proof sent,
  invoice, payment, renewal. Eight tracked steps per placement with dated
  completion, progress, and overdue risk flags as publish day approaches.
  Ticking invoice/payment keeps the money state in sync.
- **Evidence vault**: link-check history (SSRF-guarded server fetch: private
  and metadata IPs blocked, redirects re-validated, 6s timeout, 512 KB cap,
  SHA-256 hash, full page never stored), stats snapshots, screenshot
  evidence (500 KB cap, magic-byte validated, stored inline to avoid
  connected-storage billing), chronological timeline, dispute-ready export
  as Markdown or JSON, and a print-ready report page.
- **Money view** (`/money`): booked, collected, outstanding, overdue,
  30-day forecast, aging buckets, weekly forecast bars, outstanding ledger,
  and a five-step dated payment chase sequence (reminder, due today, first
  chase, firm, final notice) with drafts built from real numbers.
- **Performance intelligence**: open/click rates, cost per click, cost per
  open, effective CPM, benchmarked against your own past placements only,
  plus a sponsor ROI estimate with the click-value assumption stated.
- **Pricing helper** (`/pricing`): recipients, open rate, click rate, slot
  type in; suggested range, expected opens/clicks, reasoning, and a
  priced-under/fair/over verdict out. Rate card for all four slots with
  book-at-this-price prefill.
- **Renewal engine**: signal score from your benchmarks, payment behaviour,
  deliverables, and verified proof, with for/against reasons, next open
  slot recommendation, and short/warm/scarcity/firm pitch drafts.
  Deterministic generation, no AI service.
- **Premium proof page** (`/proof/[slug]`): executive summary, verified
  checks table, deliverables completed, audience context vs operator
  average, screenshot evidence, next-placement CTA with copy-ready booking
  reply. Price shown only if the operator opts in.

Design: clean premium SaaS/editorial on a plain white background. Ink text,
restrained deep green, ochre only as a tiny proof accent; Fraunces display
type, Public Sans body, IBM Plex Mono data labels, soft neutral card depth,
custom bar charts, calendar grid, and evidence timeline. No gradients, no
pills, no glass, no cream/yellow tint. Mobile checked at 390px with zero
horizontal overflow on every page.

## Run locally

```bash
npm install
npm run dev   # http://localhost:3210
npm test      # 19 unit tests: SSRF guards, insights, CRM, negotiation, UTM
npm run build
npm run start # then, in another shell:
node scripts/e2e.mjs  # 131 end-to-end control checks + screenshots
```

Production uses the Amplify Gen3 backend: Postgres workspace document
(one JSONB row per operator, RLS own-row), email/password auth, public
proof/link snapshots, anon booking inserts. Amplify injects
`AMPLIFY_BACKEND_URL` + `AMPLIFY_BACKEND_PUBLISHABLE_KEY` (public key, RLS
enforces; no secret key). Local dev without those env vars falls back to
seeded JSON in `data/db.json`. See `docs/backend-setup.md`. One backend
only, no S3, Bedrock, Route 53, or other separately billed services.

## Cost target

AWS Amplify Basic free tier: $0/month within allowances (5 vCPU-hours
compute including builds, 1M CDN requests, 100 GB transfer, 100 BCU-hours
backend, up to 1 GB-month database per branch). Overage is unavailable on
Basic, so allowances pause instead of billing. Backend pauses after 7 days
without branch use, so the live app gets a manual owner check every 3 to 4
days during judging. First Load JS is about 102 to 119 KB per route.

## Agent Toolkit

See `docs/agent-toolkit-proof.md` for the dated, sanitized install log.
The skill install was blocked by the build VM egress proxy and must be
rerun in an environment with normal AWS egress before any usage claim.


## v3 additions
Sponsor CRM pipeline (fit score, outreach drafts), public media kit with
reserve/waitlist form and proof wall, printable invoices synced to payment
status, UTM builder + tracked redirect links with local click log,
negotiation helper (floor, counters, bundles), audience quality page,
contract/terms checklist with agreement summary, command palette (Ctrl K),
onboarding checklist and persisted settings. Typography: Fraunces display,
Public Sans body, IBM Plex Mono data, self-hosted via Fontsource.

## Logo

Mark concept: a newsletter issue page with a highlighted green sponsor slot,
stamped by an ochre proof check breaking the page edge. No shield, no plain
letter box. In-app component: `app/components/Logo.js` (color/dark/mono).
Standalone SVG assets in `public/logo/`: mark (color, dark, mono, white),
lockups (light, dark, mono/print), `favicon.svg`, and a 1200x630
`partnerproof-og.svg`. Used in header, footer, media kit, proof page,
invoice and evidence report. Size sheet:
`docs/screenshots/logo-sheet.png` (16px to 112px, light/dark/mono).

## SEO

Set `NEXT_PUBLIC_SITE_URL` to the deployed origin (Amplify URL or custom
domain) before production build; canonical, Open Graph, Twitter card,
sitemap and robots URLs derive from it (`lib/seo.js`). Public indexable:
`/`, `/media-kit`, `/pricing`, `/audience`, `/negotiate`, `/utm`.
Private/noindex and excluded from sitemap + robots disallow: desk,
pipeline, calendar, money, settings, placements, invoices, reports and
share-by-link sponsor proof pages. Home carries truthful
SoftwareApplication + FAQ structured data matching the visible FAQ.
Fonts are self-hosted (Fontsource), logo is inline SVG, screenshot
evidence is lazy-loaded with descriptive alt text.

## Layout audit

`node scripts/audit-layout.mjs` (server running) checks all 16 pages at
1280px and 390px for horizontal overflow and any card outside the
viewport. Pipeline board wraps 4 + 3 stages on desktop, 2 on tablet,
1 stacked on mobile: all seven stages visible, no sideways cut.
