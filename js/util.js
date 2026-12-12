// Pure helpers shared by the account pages (tested in site/tests).

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // same as the server: no 0/O, 1/I
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Uppercase, no spaces/dashes; "" unless 8 valid characters remain. */
export function normalizeCode(s) {
  const c = String(s ?? "").toUpperCase().replace(/[\s-]/g, "");
  return c.length === 8 && [...c].every((ch) => ALPHABET.includes(ch)) ? c : "";
}

/** "Free" or "Premium until 12 Jan 2027". */
export function planLabel(premiumUntilIso, now) {
  if (!premiumUntilIso) return "Free";
  const d = new Date(premiumUntilIso);
  if (isNaN(d.getTime()) || d <= now) return "Free";
  return `Premium until ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function passwordProblem(pw) {
  return String(pw ?? "").length < 8 ? "Use at least 8 characters." : null;
}
