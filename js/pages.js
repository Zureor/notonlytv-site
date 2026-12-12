// Account pages: one module, the page is chosen by <body data-page="…">.
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config.js";
import { normalizeCode, passwordProblem, planLabel } from "./util.js";

const $ = (id) => document.getElementById(id);
const page = document.body.dataset.page;

function say(id, text, ok = false) {
  const el = $(id);
  el.textContent = text || "";
  el.className = text ? (ok ? "msg ok" : "msg err") : "msg";
}

function busy(form, on) {
  for (const el of form.elements) el.disabled = on;
}

const next = () => {
  const n = new URLSearchParams(location.search).get("next");
  return n && /^[a-z]+\.html$/.test(n) ? n : "account.html"; // only our own pages
};

/** Calls one of our Edge Functions; returns [data, errorText]. */
async function fn(sb, name, method, payload) {
  const { data, error } = await sb.functions.invoke(name, { method, body: payload });
  if (!error) return [data, null];
  try {
    const b = await error.context.json();
    return [null, b.error || "Something went wrong. Please try again."];
  } catch {
    return [null, "Can't reach NotOnlyTV. Check your connection and try again."];
  }
}

async function main() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    document.querySelectorAll("form, .needs-account").forEach((f) => (f.hidden = true));
    say("msg", "Accounts aren't available yet.");
    return;
  }
  // local copy, not a CDN: no third-party code runs on pages where people type passwords
  const { createClient } = await import("../vendor/supabase-js-2.120.0.mjs");
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: { session } } = await sb.auth.getSession();

  const requireSession = () => {
    if (!session) location.replace(`signin.html?next=${page}.html`);
    return !!session;
  };

  if (page === "signup") {
    $("f").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = $("email").value.trim(), pw = $("pw").value;
      const p = passwordProblem(pw);
      if (p) return say("msg", p);
      if (pw !== $("pw2").value) return say("msg", "The passwords don't match.");
      busy($("f"), true);
      const { error } = await sb.auth.signUp({ email, password: pw, options: { emailRedirectTo: `${location.origin}/account.html` } });
      busy($("f"), false);
      if (error) return say("msg", error.message);
      $("f").hidden = true;
      say("msg", "Check your email to confirm your account.", true);
    });
  }

  if (page === "signin") {
    if (session) return location.replace(next());
    $("f").addEventListener("submit", async (e) => {
      e.preventDefault();
      busy($("f"), true);
      const { error } = await sb.auth.signInWithPassword({ email: $("email").value.trim(), password: $("pw").value });
      busy($("f"), false);
      if (error) {
        return say("msg", /confirm/i.test(error.message) ? "Confirm your email first (check your inbox)." :
          /invalid/i.test(error.message) ? "Wrong email or password." : error.message);
      }
      location.replace(next());
    });
    $("forgot").addEventListener("click", async () => {
      const email = $("email").value.trim();
      if (!email) return say("msg", "Enter your email first, then press Forgot password.");
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset.html` });
      say("msg", error ? error.message : "If that email has an account, a reset link is on its way.", !error);
    });
  }

  if (page === "reset") {
    const show = () => { $("f").hidden = false; say("msg", ""); };
    sb.auth.onAuthStateChange((ev) => { if (ev === "PASSWORD_RECOVERY") show(); });
    if (session) show(); else say("msg", "Open the link from your password reset email.");
    $("f").addEventListener("submit", async (e) => {
      e.preventDefault();
      const p = passwordProblem($("pw").value);
      if (p) return say("msg", p);
      busy($("f"), true);
      const { error } = await sb.auth.updateUser({ password: $("pw").value });
      busy($("f"), false);
      if (error) return say("msg", error.message);
      $("f").hidden = true;
      say("msg", "Password changed. You're signed in.", true);
    });
  }

  if (page === "account") {
    if (!requireSession()) return;
    $("email").textContent = session.user.email;
    const { data: prof } = await sb.from("profiles").select("premium_until").eq("id", session.user.id).maybeSingle();
    $("plan").textContent = planLabel(prof?.premium_until ?? null, new Date());
    const showIptv = (iptv) => {
      $("iptv").textContent = iptv ? `${iptv.username} · ${iptv.status}` : "Not added yet";
      $("unverified").hidden = iptv?.status !== "unverified";
      if (iptv) $("iuser").value = iptv.username;
    };
    const [d, err] = await fn(sb, "iptv-login", "GET");
    if (err) say("imsg", err); else showIptv(d.iptv);
    $("f").addEventListener("submit", async (e) => {
      e.preventDefault();
      busy($("f"), true);
      say("imsg", "Checking with your provider …", true);
      const [r, err2] = await fn(sb, "iptv-login", "POST", { username: $("iuser").value, password: $("ipass").value });
      busy($("f"), false);
      if (err2) return say("imsg", err2);
      $("ipass").value = "";
      showIptv(r.iptv);
      say("imsg", "Saved. Your TV will use it next time it starts.", true);
    });
    $("signout").addEventListener("click", async () => { await sb.auth.signOut({ scope: "local" }); location.replace("signin.html"); });
  }

  if (page === "tv") {
    if (!requireSession()) return;
    $("f").addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = normalizeCode($("code").value);
      if (!code) return say("msg", "Enter the 8 characters shown on your TV.");
      busy($("f"), true);
      const [, err] = await fn(sb, "tv-code", "POST", { action: "approve", code });
      busy($("f"), false);
      if (err) return say("msg", err);
      $("f").hidden = true;
      say("msg", "Your TV is signing in now.", true);
    });
  }
}

main().catch(() => say("msg", "Can't reach NotOnlyTV. Check your connection and try again."));
