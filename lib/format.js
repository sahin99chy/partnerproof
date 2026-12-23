// Pure formatting + derived-stat helpers. Safe on client and server.
export function money(cents, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format((cents || 0) / 100);
}
export function moneyExact(cents, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format((cents || 0) / 100);
}
export function num(n) { return (n ?? 0).toLocaleString("en-US"); }
export function pct(n, digits = 1) { return `${(n ?? 0).toFixed(digits)}%`; }
export function derivedStats(p) {
  const s = p?.stats;
  if (!s) return null;
  return {
    ...s,
    openRate: s.recipients ? (s.opens / s.recipients) * 100 : 0,
    clickRate: s.opens ? (s.sponsorClicks / s.opens) * 100 : 0,
    clickRateRecipients: s.recipients ? (s.sponsorClicks / s.recipients) * 100 : 0,
    viewRate: s.recipients ? (s.views / s.recipients) * 100 : 0,
  };
}
export function daysOverdue(p, now = new Date()) {
  if (!p || p.paymentStatus === "paid" || !p.dueDate) return 0;
  const diff = Math.floor((now - new Date(`${p.dueDate}T23:59:59`)) / 86400000);
  return Math.max(0, diff);
}
export function daysUntil(dateStr, now = new Date()) {
  if (!dateStr) return null;
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  return Math.round((new Date(`${dateStr}T00:00:00`) - start) / 86400000);
}
export function fmtDate(dateStr) {
  if (!dateStr) return "not set";
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
export function fmtDateTime(iso) {
  if (!iso) return "not recorded";
  return new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";
}
export const SLOT_TYPES = ["Dedicated issue", "Top placement", "Mid-issue Spotlight", "Footer placement"];
export const PAYMENT_LABELS = { unpaid: "Unpaid", invoice_sent: "Invoice sent", paid: "Paid", overdue: "Overdue" };
