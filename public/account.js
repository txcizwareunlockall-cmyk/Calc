const $ = (s) => document.querySelector(s);
const views = { signin: "Sign in", signup: "Create account", forgot: "Reset password", reset: "New password", me: "Account" };
// The invite code sits after # so it is never sent to a server log.
const invite = new URLSearchParams(location.hash.slice(1)).get("invite");
if (invite) history.replaceState(null, "", "/account");

function say(text, kind = "") { const m = $("#msg"); m.textContent = text || ""; m.className = "msg " + kind; m.hidden = !text; }
function view(id) { for (const k in views) $("#" + k).hidden = k !== id; $("#title").textContent = views[id]; }
const nice = (e) => ({
  invalid_credentials: "That email and password don’t match.",
  email_not_confirmed: "Confirm your email first. Check your inbox for the link.",
  user_already_exists: "That email already has an account. Sign in instead.",
  email_address_not_authorized: "This site can’t send email to that address yet. Ask the admin.",
  over_email_send_rate_limit: "Too many emails were sent. Try again in an hour.",
  weak_password: "Choose a stronger password.",
}[e?.code] || e?.message || "Something went wrong. Try again.");

async function showMe() {
  const p = await CalcAuth.profile();
  if (!p) return view(invite ? "signup" : "signin");
  $("#who").textContent = p.display_name ? `${p.display_name} (${p.email})` : p.email;
  $("#status").textContent = { pending: "Waiting", active: "Active", suspended: "Suspended" }[p.status];
  $("#status").className = "pill " + p.status;
  const allowed = [["can_notes", "Notes"], ["can_secrets", "Secrets"], ["can_photos", "Photos"], ["can_files", "Files"]].filter(([k]) => p[k]).map(([, n]) => n);
  $("#explain").textContent = p.status === "pending" ? "An admin needs to approve your account. Check back here soon."
    : p.status === "suspended" ? "An admin has suspended this account."
    : `You can use: ${allowed.join(", ") || "nothing yet"}.`;
  $("#toAdmin").hidden = !(p.role === "admin" && p.status === "active");
  view("me");
}

function onSubmit(id, fn) {
  $("#" + id).addEventListener("submit", async (e) => {
    e.preventDefault();
    const b = e.submitter || e.target.querySelector("button.p");
    b.disabled = true; say("");
    try { await fn(Object.fromEntries(new FormData(e.target)), await CalcAuth.connect()); } catch (err) { say(nice(err), "bad"); } finally { b.disabled = false; }
  });
}
const must = ({ data, error }) => { if (error) throw error; return data; };
const back = location.origin + "/account";

onSubmit("signin", async (f, db) => { must(await db.auth.signInWithPassword({ email: f.email, password: f.password })); await showMe(); });
onSubmit("signup", async (f, db) => {
  const data = { display_name: f.name.trim() };
  if (invite) data.invite = invite;
  const r = must(await db.auth.signUp({ email: f.email, password: f.password, options: { data, emailRedirectTo: back } }));
  if (r.session) return showMe();
  view("signin"); say("Check your email for a confirmation link, then sign in here.", "ok");
});
onSubmit("forgot", async (f, db) => { must(await db.auth.resetPasswordForEmail(f.email, { redirectTo: back })); say("If that email has an account, a reset link is on its way.", "ok"); });
onSubmit("reset", async (f, db) => { must(await db.auth.updateUser({ password: f.password })); await showMe(); say("Password changed.", "ok"); });

document.addEventListener("click", (e) => { const g = e.target.closest("[data-go]"); if (g) { say(""); view(g.dataset.go); } });
$("#changePw").onclick = () => { say(""); view("reset"); };
$("#out").onclick = async () => { try { must(await (await CalcAuth.connect()).auth.signOut({ scope: "local" })) ?? 0; } catch (e) { return say(nice(e), "bad"); } CalcAuth.clear(); view("signin"); say("Signed out."); };

(async () => {
  try {
    const db = await CalcAuth.connect();
    let recovering = false;
    db.auth.onAuthStateChange((ev) => { if (ev === "PASSWORD_RECOVERY") { recovering = true; view("reset"); } });
    await db.auth.getSession();
    await new Promise((r) => setTimeout(r, 0));
    if (!recovering) await showMe();
    if (invite && !$("#signup").hidden) say("You’ve been invited. Create your account to join.", "ok");
  } catch (e) { view("signin"); say(nice(e), "bad"); }
})();
