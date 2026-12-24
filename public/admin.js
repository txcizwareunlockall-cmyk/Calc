const $ = (s) => document.querySelector(s);
const PERMS = [["can_notes", "Notes"], ["can_secrets", "Secrets"], ["can_photos", "Photos"], ["can_files", "Files"]];
let db, me, people = [];

// Builds elements with textContent only, so names typed by users can never run as code.
function h(tag, props = {}, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.filter((x) => x != null)); return e; }
function say(text, kind = "") { const m = $("#msg"); m.textContent = text || ""; m.className = "msg " + kind; m.hidden = !text; }
const must = ({ data, error }) => { if (error) throw error; return data; };
const when = (t) => new Date(t).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const run = (fn) => async (...a) => { say(""); try { await fn(...a); } catch (e) { say(e.message || "Something went wrong.", "bad"); } };

async function loadPeople() { people = must(await db.from("profiles").select("*").order("created_at", { ascending: false }).limit(1000)); drawPeople(); }
async function save(p, change) {
  try {
    const rows = must(await db.from("profiles").update(change).eq("id", p.id).select());
    if (!rows.length) throw new Error("You don’t have permission to change that.");
    Object.assign(p, rows[0]); say(`Saved ${p.email}.`, "ok");
  } catch (e) { say(e.message, "bad"); }
  drawPeople();
}
function drawPeople() {
  const q = $("#q").value.trim().toLowerCase(), order = { pending: 0, active: 1, suspended: 2 };
  const list = people.filter((p) => `${p.email} ${p.display_name || ""}`.toLowerCase().includes(q)).sort((a, b) => order[a.status] - order[b.status]);
  $("#peopleList").replaceChildren(...(list.length ? list.map(card) : [h("p", { className: "mute" }, "No one found.")]));
}
function card(p) {
  const self = p.id === me.id;
  const select = (label, key, opts) => { const s = h("select", { disabled: self }, ...opts.map(([v, t]) => h("option", { value: v }, t))); s.value = p[key]; s.onchange = () => { s.disabled = true; save(p, { [key]: s.value }); }; return h("label", {}, label, s); };
  const checks = PERMS.map(([k, n]) => { const c = h("input", { type: "checkbox", checked: p[k] }); c.onchange = () => { c.disabled = true; save(p, { [k]: c.checked }); }; return h("label", { className: "check" }, c, n); });
  return h("article", { className: "card" },
    h("div", { className: "row" }, h("div", { className: "grow" }, h("div", { className: "who" }, p.display_name || p.email), p.display_name ? h("div", { className: "mute who" }, p.email) : null),
      h("span", { className: "pill " + p.status }, { pending: "Waiting", active: "Active", suspended: "Suspended" }[p.status])),
    p.status === "pending" ? h("button", { className: "p", onclick: () => save(p, { status: "active" }) }, "Approve") : null,
    h("div", { className: "two" }, select("Role", "role", [["member", "Member"], ["admin", "Admin"]]), select("Status", "status", [["pending", "Waiting"], ["active", "Active"], ["suspended", "Suspended"]])),
    h("div", { className: "row" }, ...checks),
    h("p", { className: "mute" }, self ? "This is you. Another admin has to change your role or status." : "Joined " + when(p.created_at)));
}

async function loadInvites() {
  const list = must(await db.from("invites").select("*").order("created_at", { ascending: false }).limit(100));
  $("#inviteList").replaceChildren(...list.map((i) => {
    const state = i.used_at ? "Used" : new Date(i.expires_at) < new Date() ? "Expired" : "Not used yet";
    return h("article", { className: "card" }, h("div", { className: "row" }, h("div", { className: "grow who" }, i.label || "Invite"), h("span", { className: "pill" }, state)),
      h("p", { className: "mute" }, `${i.role === "admin" ? "Admin" : "Member"} · ${PERMS.filter(([k]) => i[k]).map(([, n]) => n).join(", ") || "no permissions"} · made ${when(i.created_at)}`),
      h("button", { className: "d", onclick: run(async () => { must(await db.from("invites").delete().eq("id", i.id)); await loadInvites(); }) }, i.used_at ? "Remove from list" : "Cancel invite"));
  }));
}
$("#inviteForm").onsubmit = (e) => { e.preventDefault(); run(async () => {
  const f = e.target.elements, b = e.submitter; if (b) b.disabled = true;
  try {
    const token = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, "0")).join("");
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)))].map((x) => x.toString(16).padStart(2, "0")).join("");
    must(await db.from("invites").insert({ token_hash: hash, label: f.label.value.trim() || null, role: f.role.value, can_notes: f.can_notes.checked, can_secrets: f.can_secrets.checked, can_photos: f.can_photos.checked, can_files: f.can_files.checked }));
    $("#link").value = `${location.origin}/account#invite=${token}`; $("#linkBox").hidden = false; await loadInvites();
  } finally { if (b) b.disabled = false; }
})(); };
$("#copy").onclick = async () => { try { await navigator.clipboard.writeText($("#link").value); say("Link copied.", "ok"); } catch { $("#link").select(); say("Copy the selected link."); } };

async function loadSettings() { $("#auto").checked = must(await db.from("app_settings").select("auto_approve").single()).auto_approve; }
$("#auto").onchange = run(async () => { const v = $("#auto").checked; try { must(await db.from("app_settings").update({ auto_approve: v }).eq("id", true)); say("Saved.", "ok"); } finally { await loadSettings(); } });

const ACTIONS = { "profiles.insert": "Signed up", "profiles.update": "Account changed", "invites.insert": "Invite made", "invites.delete": "Invite removed", "app_settings.update": "Sign-up setting changed" };
const FIELDS = { role: "role", status: "status", can_notes: "Notes", can_secrets: "Secrets", can_photos: "Photos", can_files: "Files", auto_approve: "automatic approval", label: "for" };
async function loadLog() {
  const list = must(await db.from("audit_log").select("*").order("id", { ascending: false }).limit(100));
  $("#logList").replaceChildren(...(list.length ? list.map((l) => {
    const d = Object.entries(l.details).filter(([, v]) => v !== null).map(([k, v]) => `${FIELDS[k] || k}: ${v === true ? "on" : v === false ? "off" : v}`).join(", ");
    return h("div", { className: "log" }, h("b", {}, (ACTIONS[l.action] || l.action) + (l.target_email ? ": " + l.target_email : "")), d ? h("span", {}, d) : null, h("span", { className: "mute" }, `${when(l.at)} · by ${l.actor_email || "system"}`));
  }) : [h("p", { className: "mute" }, "Nothing yet.")]));
}

const LOAD = { people: loadPeople, invites: loadInvites, settings: loadSettings, log: loadLog };
const go = run(async (t) => { for (const k in LOAD) $("#" + k).hidden = k !== t; document.querySelectorAll("[data-t]").forEach((b) => b.setAttribute("aria-selected", b.dataset.t === t)); await LOAD[t](); });
document.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => go(b.dataset.t));
$("#q").oninput = drawPeople;

(async () => {
  try {
    db = await CalcAuth.connect(); me = await CalcAuth.profile();
    if (!me) return location.replace("/account");
    if (me.role !== "admin" || me.status !== "active") return say("This page is only for admins.", "bad");
    $("#app").hidden = false; await go("people");
  } catch (e) { say(e.message || "Could not load. Check your connection.", "bad"); }
})();
