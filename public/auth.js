// Shared sign-in helper. Keeps a small copy of the person's permissions so the app works offline.
window.CalcAuth = (() => {
  const CACHE = "calc-account";
  let client;
  const cached = () => { try { return JSON.parse(localStorage.getItem(CACHE)); } catch { return null; } };
  const store = (p) => { try { p ? localStorage.setItem(CACHE, JSON.stringify(p)) : localStorage.removeItem(CACHE); } catch {} };
  const load = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("Could not load " + src)); document.head.append(s); });
  const connect = () => client ??= (async () => {
    const [cfg] = await Promise.all([fetch("/api/config").then((r) => { if (!r.ok) throw new Error("Server not available"); return r.json(); }), window.supabase || load("/vendor/supabase.js")]);
    return window.supabase.createClient(cfg.url, cfg.key, { auth: { storageKey: "calc-session" } });
  })().catch((e) => { client = undefined; throw e; });
  // Latest profile from Supabase, or null when signed out.
  async function profile() {
    const db = await connect();
    const { data: { session }, error: se } = await db.auth.getSession();
    if (se) throw se;
    if (!session) { store(null); return null; }
    const { data, error } = await db.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
    if (error) throw error;
    store(data);
    return data;
  }
  const hasSession = () => { try { return !!localStorage.getItem("calc-session"); } catch { return false; } };
  return { connect, profile, cached, hasSession, clear: () => store(null) };
})();
