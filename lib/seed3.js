// Fictional v3 demo data: CRM pipeline, settings, tracked links.
export const seedSettings = {
  newsletterName: "Builder Hustle (demo desk)", operatorName: "Sahin",
  tagline: "Tools and tactics for people building with AI agents.",
  subscribers: 9400, avgOpenRate: 33.1, cadence: "3 issues a week",
  rates: { dedicated: 25000, top: 10000, spotlight: 5000, footer: 5000 },
  paymentTerms: "Net 7. Payment confirms the slot; proof page within 48 hours of publish.",
  segmentNotes: "Founders and indie builders, 62% US/EU. Tool sponsors outperform courses 2:1 on clicks. Mid-issue Spotlight is the sweet spot: dedicated money without dedicated fatigue.",
  onboarding: { profile: true, rates: true, firstPlacement: true, mediaKit: false, invoice: false, proofSent: true },
};
export const seedProspects = [
  { id: "pr-1", company: "Loopwire", contactName: "Maya", category: "Automation", stage: "negotiating", budgetCents: 15000, audienceFit: 9, warmIntro: true, pastSponsor: false, launchWindow: true, fitNote: "agent workflow tool, exact reader fit", lastTouch: "2026-12-22", nextAction: "Send bundle counter, 3 Spotlights", nextDate: "2026-12-24" },
  { id: "pr-2", company: "Fernway Studio", contactName: "Tom (demo)", category: "Design", stage: "paid", budgetCents: 5000, audienceFit: 6, warmIntro: false, pastSponsor: true, launchWindow: false, fitNote: "overdue footer, chase before renewal talk", lastTouch: "2026-12-23", nextAction: "Payment chase step 2", nextDate: "2026-12-26" },
  { id: "pr-3", company: "Northwind Analytics", contactName: "Priya (demo)", category: "Analytics", stage: "renewal", budgetCents: 10000, audienceFit: 9, warmIntro: true, pastSponsor: true, launchWindow: false, fitNote: "57 clicks, happy, renewal window open", lastTouch: "2026-12-21", nextAction: "Renewal pitch with January scarcity", nextDate: "2026-12-24" },
  { id: "pr-4", company: "Stackline", contactName: "Dev", category: "DevTools", stage: "contacted", budgetCents: 10000, audienceFit: 8, warmIntro: false, pastSponsor: false, launchWindow: true, fitNote: "launching January, needs builders", lastTouch: "2026-12-20", nextAction: "Follow-up with media kit", nextDate: "2026-12-27" },
  { id: "pr-5", company: "Quietmetrics", contactName: "Ana", category: "Analytics", stage: "prospect", budgetCents: 0, audienceFit: 7, warmIntro: false, pastSponsor: false, launchWindow: false, fitNote: "sponsors two similar newsletters", lastTouch: null, nextAction: "First outreach", nextDate: "2026-12-28" },
  { id: "pr-6", company: "Atlas Forms", contactName: "Demo contact", category: "Forms", stage: "booked", budgetCents: 6500, audienceFit: 8, warmIntro: false, pastSponsor: false, launchWindow: false, fitNote: "booked 30 Dec, banner missing", lastTouch: "2026-12-22", nextAction: "Chase banner creative", nextDate: "2026-12-27" },
  { id: "pr-7", company: "Oldcourse Co", contactName: "Demo contact", category: "Courses", stage: "lost", budgetCents: 3000, audienceFit: 3, warmIntro: false, pastSponsor: false, launchWindow: false, fitNote: "wanted $30 dedicated, below floor", lastTouch: "2026-12-10", nextAction: "Revisit if budget grows", nextDate: null },
];
export const seedLinks = [
  { code: "northwind-dec", destination: "https://example.com/northwind?utm_source=newsletter&utm_medium=sponsor&utm_campaign=quiet-tools", sponsor: "Northwind Analytics", clicks: [{ at: "2026-12-20T10:12:00.000Z" }, { at: "2026-12-20T11:03:00.000Z" }, { at: "2026-12-21T09:44:00.000Z" }] },
];
export const seedBookings = [];
