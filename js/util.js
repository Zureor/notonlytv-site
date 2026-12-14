// Pure helpers shared by the account pages (tested in site/tests).

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // same as the server: no 0/O, 1/I
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Uppercase, no spaces/dashes; "" unless 8 valid characters remain. */
export function normalizeCode(s) {
  const c = String(s ?? "").toUpperCase().replace(/[\s-]/g, "");
  return c.length === 8 && [...c].every((ch) => ALPHABET.includes(ch)) ? c : "";
}

const day = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

/** premium_until from year 9999 on is lifetime (same rule as the server). */
export const isLifetime = (premiumUntilIso) => !!premiumUntilIso && new Date(premiumUntilIso).getUTCFullYear() >= 9999;

/** "Free", "Premium until 12 Jan 2027" or "Premium for life". */
export function planLabel(premiumUntilIso, now) {
  if (!premiumUntilIso) return "Free";
  const d = new Date(premiumUntilIso);
  if (isNaN(d.getTime()) || d <= now) return "Free";
  return isLifetime(premiumUntilIso) ? "Premium for life" : `Premium until ${day(d)}`;
}

const PLAN_NAMES = { month: "1 month", quarter: "3 months", year: "1 year", lifetime: "Lifetime" };

/** One payment-history line: "12 Dec 2026 · 1 year · $10 · BTC". */
export function paymentLine(p) {
  const usd = Number(p.price_usd);
  const price = Number.isInteger(usd) ? `$${usd}` : `$${usd.toFixed(2)}`;
  const coin = p.pay_currency ? ` · ${String(p.pay_currency).toUpperCase()}` : "";
  return `${day(new Date(p.paid_at))} · ${PLAN_NAMES[p.plan] ?? p.plan} · ${price}${coin}`;
}

export function passwordProblem(pw) {
  return String(pw ?? "").length < 8 ? "Use at least 8 characters." : null;
}
