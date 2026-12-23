// Fictional demo data only. No real sponsor names, stats, or screenshots.
// Seven placements tell the whole operator story: paid wins, an overdue
// footer, two booked future slots, and one deliberate slot conflict.
const done = (at) => ({ done: true, at });
const todo = { done: false, at: null };
const allDone = (dates) => Object.fromEntries(
  ["copyReceived","bannerReceived","utmLink","published","proofSent","invoiceSent","paymentReceived","renewalAsked"]
    .map((k, i) => [k, dates[i] ? done(dates[i]) : todo])
);

export const seedPlacements = [
  {
    id: "demo-northwind", sponsorName: "Northwind Analytics", contactName: "Priya (demo)",
    issueTitle: "The quiet tools issue", slotType: "Mid-issue Spotlight",
    priceCents: 5000, currency: "USD", publishDate: "2026-12-19",
    liveUrl: "https://example.com/newsletter/quiet-tools", destinationUrl: "https://example.com/northwind?utm_source=newsletter",
    status: "published", paymentStatus: "paid", dueDate: "2026-12-26", followUpDate: "2026-12-24",
    publicSlug: "northwind-quiet-tools-demo", showPrice: true, demo: true,
    notes: "Demo: happy sponsor, renewal window open.",
    deliverables: allDone(["2026-12-16","2026-12-16","2026-12-18","2026-12-19","2026-12-21","2026-12-19","2026-12-22", null]),
    stats: { recipients: 9312, opens: 3148, views: 3704, sponsorClicks: 57, sourceLabel: "Demo data, self-reported", recordedAt: "2026-12-21T09:00:00.000Z" },
    statsHistory: [
      { recipients: 9312, opens: 2610, views: 2980, sponsorClicks: 41, sourceLabel: "Demo data, self-reported (day 1)", recordedAt: "2026-12-20T09:00:00.000Z" },
      { recipients: 9312, opens: 3148, views: 3704, sponsorClicks: 57, sourceLabel: "Demo data, self-reported", recordedAt: "2026-12-21T09:00:00.000Z" },
    ],
    linkCheck: { checkedAt: "2026-12-21T09:05:00.000Z", httpStatus: 200, finalUrl: "https://example.com/newsletter/quiet-tools", pageTitle: "The quiet tools issue", sponsorFound: true, destinationFound: true, htmlSha256: "9f2c41aa7bd0e5c18a3f6d204b91e77c5a08d3f1b6e9240ac57d18f03b6e5a421", errorMessage: null },
    linkChecks: [
      { checkedAt: "2026-12-19T10:05:00.000Z", httpStatus: 200, finalUrl: "https://example.com/newsletter/quiet-tools", pageTitle: "The quiet tools issue", sponsorFound: true, destinationFound: true, htmlSha256: "7a1d09bc4e55f20893c61d7a40b2e6f19c8d35a072b4e6f81c09d2a53b7e6f104", errorMessage: null },
      { checkedAt: "2026-12-21T09:05:00.000Z", httpStatus: 200, finalUrl: "https://example.com/newsletter/quiet-tools", pageTitle: "The quiet tools issue", sponsorFound: true, destinationFound: true, htmlSha256: "9f2c41aa7bd0e5c18a3f6d204b91e77c5a08d3f1b6e9240ac57d18f03b6e5a421", errorMessage: null },
    ],
    screenshot: null, createdAt: "2026-12-14T08:00:00.000Z",
  },
  {
    id: "demo-fernway", sponsorName: "Fernway Studio", contactName: "Tom (demo)",
    issueTitle: "Ship the small thing first", slotType: "Footer placement",
    priceCents: 5000, currency: "USD", publishDate: "2026-12-12",
    liveUrl: "https://example.com/newsletter/small-thing", destinationUrl: "https://example.com/fernway",
    status: "published", paymentStatus: "overdue", dueDate: "2026-12-19", followUpDate: "2026-12-23",
    publicSlug: "fernway-small-thing-demo", showPrice: false, demo: true,
    notes: "Demo: proof never sent, payment overdue. The classic solo-operator leak.",
    deliverables: allDone(["2026-12-09","2026-12-10", null,"2026-12-12", null,"2026-12-13", null, null]),
    stats: { recipients: 9020, opens: 2961, views: 3410, sponsorClicks: 38, sourceLabel: "Demo data, self-reported", recordedAt: "2026-12-14T09:00:00.000Z" },
    statsHistory: [{ recipients: 9020, opens: 2961, views: 3410, sponsorClicks: 38, sourceLabel: "Demo data, self-reported", recordedAt: "2026-12-14T09:00:00.000Z" }],
    linkCheck: null, linkChecks: [], screenshot: null, createdAt: "2026-12-07T08:00:00.000Z",
  },
  {
    id: "demo-harbor", sponsorName: "Harbor & Pine", contactName: "Demo contact",
    issueTitle: "Year-end systems audit", slotType: "Dedicated issue",
    priceCents: 25000, currency: "USD", publishDate: "2026-12-05",
    liveUrl: "https://example.com/newsletter/systems-audit", destinationUrl: "https://example.com/harbor?utm_source=newsletter",
    status: "published", paymentStatus: "paid", dueDate: "2026-12-12", followUpDate: null,
    publicSlug: "harbor-pine-systems-audit-demo", showPrice: true, demo: true, notes: "",
    deliverables: allDone(["2026-12-01","2026-12-02","2026-12-04","2026-12-05","2026-12-07","2026-12-05","2026-12-10","2026-12-15"]),
    stats: { recipients: 8840, opens: 2985, views: 3512, sponsorClicks: 112, sourceLabel: "Demo data, self-reported", recordedAt: "2026-12-07T09:00:00.000Z" },
    statsHistory: [{ recipients: 8840, opens: 2985, views: 3512, sponsorClicks: 112, sourceLabel: "Demo data, self-reported", recordedAt: "2026-12-07T09:00:00.000Z" }],
    linkCheck: { checkedAt: "2026-12-07T09:10:00.000Z", httpStatus: 200, finalUrl: "https://example.com/newsletter/systems-audit", pageTitle: "Year-end systems audit", sponsorFound: true, destinationFound: true, htmlSha256: "c41b8e02a97d3f65018b2c94e7a05d31f6b829c04d7e51a93b206f84c5d17e902", errorMessage: null },
    linkChecks: [{ checkedAt: "2026-12-07T09:10:00.000Z", httpStatus: 200, finalUrl: "https://example.com/newsletter/systems-audit", pageTitle: "Year-end systems audit", sponsorFound: true, destinationFound: true, htmlSha256: "c41b8e02a97d3f65018b2c94e7a05d31f6b829c04d7e51a93b206f84c5d17e902", errorMessage: null }],
    screenshot: null, createdAt: "2026-11-29T08:00:00.000Z",
  },
  {
    id: "demo-copperline", sponsorName: "Copperline CRM", contactName: "Demo contact",
    issueTitle: "Automations that pay rent", slotType: "Top placement",
    priceCents: 10000, currency: "USD", publishDate: "2026-11-28",
    liveUrl: "https://example.com/newsletter/automations", destinationUrl: "https://example.com/copperline?utm_source=newsletter",
    status: "published", paymentStatus: "paid", dueDate: "2026-12-05", followUpDate: null,
    publicSlug: "copperline-automations-demo", showPrice: false, demo: true, notes: "",
    deliverables: allDone(["2026-11-24","2026-11-25","2026-11-27","2026-11-28","2026-11-30","2026-11-28","2026-12-03","2026-12-08"]),
    stats: { recipients: 8615, opens: 2744, views: 3206, sponsorClicks: 74, sourceLabel: "Demo data, self-reported", recordedAt: "2026-11-30T09:00:00.000Z" },
    statsHistory: [{ recipients: 8615, opens: 2744, views: 3206, sponsorClicks: 74, sourceLabel: "Demo data, self-reported", recordedAt: "2026-11-30T09:00:00.000Z" }],
    linkCheck: { checkedAt: "2026-11-30T09:10:00.000Z", httpStatus: 200, finalUrl: "https://example.com/newsletter/automations", pageTitle: "Automations that pay rent", sponsorFound: true, destinationFound: true, htmlSha256: "5e07a1c94b2d6083f17a95c40e6b28d13f79a05c62e84b17d309f56a2c81e47d03", errorMessage: null },
    linkChecks: [{ checkedAt: "2026-11-30T09:10:00.000Z", httpStatus: 200, finalUrl: "https://example.com/newsletter/automations", pageTitle: "Automations that pay rent", sponsorFound: true, destinationFound: true, htmlSha256: "5e07a1c94b2d6083f17a95c40e6b28d13f79a05c62e84b17d309f56a2c81e47d03", errorMessage: null }],
    screenshot: null, createdAt: "2026-11-22T08:00:00.000Z",
  },
  {
    id: "demo-atlas", sponsorName: "Atlas Forms", contactName: "Demo contact",
    issueTitle: "January planning issue", slotType: "Mid-issue Spotlight",
    priceCents: 6500, currency: "USD", publishDate: "2026-12-30",
    liveUrl: "https://example.com/newsletter/january-planning", destinationUrl: "https://example.com/atlas?utm_source=newsletter",
    status: "booked", paymentStatus: "invoice_sent", dueDate: "2027-01-06", followUpDate: "2026-12-27",
    publicSlug: "atlas-forms-january-demo", showPrice: false, demo: true,
    notes: "Demo: banner still missing, publish in a week.",
    deliverables: allDone(["2026-12-21", null,"2026-12-22", null, null,"2026-12-22", null, null]),
    stats: null, statsHistory: [], linkCheck: null, linkChecks: [], screenshot: null,
    createdAt: "2026-12-18T08:00:00.000Z",
  },
  {
    id: "demo-northwind-renewal", sponsorName: "Northwind Analytics", contactName: "Priya (demo)",
    issueTitle: "January planning issue", slotType: "Mid-issue Spotlight",
    priceCents: 5500, currency: "USD", publishDate: "2026-12-30",
    liveUrl: "https://example.com/newsletter/january-planning", destinationUrl: "https://example.com/northwind?utm_source=newsletter",
    status: "booked", paymentStatus: "unpaid", dueDate: "2027-01-06", followUpDate: "2026-12-28",
    publicSlug: "northwind-january-renewal-demo", showPrice: false, demo: true,
    notes: "Demo: same slot and date as Atlas Forms. PartnerProof flags the conflict.",
    deliverables: allDone([null, null, null, null, null, null, null, null]),
    stats: null, statsHistory: [], linkCheck: null, linkChecks: [], screenshot: null,
    createdAt: "2026-12-22T08:00:00.000Z",
  },
  {
    id: "demo-meadow", sponsorName: "Meadow Metrics", contactName: "Demo contact",
    issueTitle: "Metrics without dashboards", slotType: "Footer placement",
    priceCents: 5000, currency: "USD", publishDate: "2027-01-06",
    liveUrl: "https://example.com/newsletter/metrics", destinationUrl: "https://example.com/meadow",
    status: "booked", paymentStatus: "unpaid", dueDate: "2027-01-13", followUpDate: "2026-12-29",
    publicSlug: "meadow-metrics-demo", showPrice: false, demo: true, notes: "",
    deliverables: allDone([null, null, null, null, null, null, null, null]),
    stats: null, statsHistory: [], linkCheck: null, linkChecks: [], screenshot: null,
    createdAt: "2026-12-20T08:00:00.000Z",
  },
];
