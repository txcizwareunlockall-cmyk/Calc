// Files in /public are served first. This code only handles /api/*.
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { allow: "GET" } });

    if (pathname === "/api/config") {
      return Response.json({ url: env.SUPABASE_URL, key: env.SUPABASE_KEY }, { headers: { "cache-control": "no-store" } });
    }
    if (pathname === "/api/health") {
      let status = 0;
      try {
        const r = await fetch(env.SUPABASE_URL + "/auth/v1/settings", { headers: { apikey: env.SUPABASE_KEY }, signal: AbortSignal.timeout(8000) });
        status = r.status;
        await r.body?.cancel();
      } catch (e) {
        console.error(JSON.stringify({ message: "Supabase unreachable", error: String(e) }));
      }
      const ok = status === 200;
      return Response.json({ worker: "ok", supabase: ok ? "connected" : "error", status }, { status: ok ? 200 : 502, headers: { "cache-control": "no-store" } });
    }
    return Response.json({ error: "Not found" }, { status: 404 });
  },
};
