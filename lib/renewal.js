import { money, derivedStats, daysOverdue, fmtDate } from "./format.js";
import { chaseSequence, nextAvailableSlot, performance } from "./insights.js";

// Deterministic drafts from measured results. No AI API, no paid service.
function resultsLine(p) {
  const s = derivedStats(p);
  return s
    ? `${s.opens.toLocaleString()} opens (${s.openRate.toFixed(1)}% open rate) and ${s.sponsorClicks} sponsor link clicks`
    : "results recorded on the proof page";
}
export function renewalDraft(p, tone = "warm", placements = []) {
  const results = resultsLine(p);
  const price = money(p.priceCents, p.currency);
  const next = placements.length ? nextAvailableSlot(placements, p.slotType) : null;
  const slotLine = next ? `The next open ${p.slotType} is the week of ${next.weekLabel}.` : "I can share the next open dates.";
  const perf = performance(p);
  const cpcLine = perf?.costPerClick ? ` That worked out to about $${perf.costPerClick.toFixed(2)} per sponsor click.` : "";
  if (tone === "short") {
    return `Hi ${p.sponsorName} team,\n\nYour ${p.slotType} in "${p.issueTitle}" is live and verified: ${results}.${cpcLine} Proof page is in my last note.\n\n${slotLine} Want me to hold it at ${price}?\n\nThanks,\nSahin`;
  }
  if (tone === "firm") {
    const overdue = daysOverdue(p);
    return `Hi ${p.sponsorName} team,\n\nFollowing up on payment for your ${p.slotType} in "${p.issueTitle}", published ${fmtDate(p.publishDate)}. The placement ran as agreed: ${results}, with the live link verified on the proof page.\n\nThe agreed amount is ${price}${overdue ? `, now ${overdue} day${overdue === 1 ? "" : "s"} past the ${fmtDate(p.dueDate)} due date` : ""}. Please confirm when payment will be sent so I can close this out and hold your next slot.\n\nThanks,\nSahin`;
  }
  if (tone === "scarcity") {
    return `Hi ${p.sponsorName} team,\n\nQuick heads-up before I open the calendar: your ${p.slotType} in "${p.issueTitle}" delivered ${results}.${cpcLine}\n\n${slotLine} Sponsor slots are one per issue and they go to renewals first. I can hold that week for you at ${price} until Friday, then it opens to the waitlist.\n\nWant it held?\n\nThanks,\nSahin`;
  }
  return `Hi ${p.sponsorName} team,\n\nThanks again for backing "${p.issueTitle}". Your ${p.slotType} is live, the link check passed, and the proof page shows ${results}.${cpcLine} Stats are labelled self-reported, exactly as recorded.\n\nIf the placement worked for you, I would love to run it again. ${slotLine} Same ${price}, same slot.\n\nThanks,\nSahin`;
}

// Payment chase sequence: five dated drafts from reminder to final notice.
export function chaseDraft(p, stepIndex = 0) {
  const seq = chaseSequence(p);
  const step = seq[stepIndex] || seq[0];
  const price = money(p.priceCents, p.currency);
  const results = resultsLine(p);
  const overdue = daysOverdue(p);
  const bodies = [
    `Hi ${p.sponsorName} team,\n\nFriendly reminder that ${price} for your ${p.slotType} in "${p.issueTitle}" is due ${fmtDate(p.dueDate)}. The placement is live and the proof page shows ${results}.\n\nShout if you need the invoice resent.\n\nThanks,\nSahin`,
    `Hi ${p.sponsorName} team,\n\n${price} for your ${p.slotType} in "${p.issueTitle}" is due today, ${fmtDate(p.dueDate)}. Proof of the placement, link check, and results are on the proof page I sent.\n\nPlease confirm payment is on its way.\n\nThanks,\nSahin`,
    `Hi ${p.sponsorName} team,\n\nChecking in on the ${price} for "${p.issueTitle}", due ${fmtDate(p.dueDate)}. The placement delivered ${results} and the live link is verified.\n\nCan you confirm the payment date today?\n\nThanks,\nSahin`,
    `Hi ${p.sponsorName} team,\n\nThis is now ${overdue || 7} days past the ${fmtDate(p.dueDate)} due date for the ${price} ${p.slotType} in "${p.issueTitle}", which ran as agreed: ${results}.\n\nPlease send payment this week, or tell me exactly when it will land so I can plan around it.\n\nThanks,\nSahin`,
    `Hi ${p.sponsorName} team,\n\nFinal notice on the ${price} for your ${p.slotType} in "${p.issueTitle}", published ${fmtDate(p.publishDate)} and verified on the proof page (${results}). It is ${overdue || 14} days overdue.\n\nIf payment cannot be made, please say so plainly and we will agree a date in writing. I cannot hold future slots while this is open.\n\nThanks,\nSahin`,
  ];
  return { step, body: bodies[Math.min(stepIndex, bodies.length - 1)] };
}
