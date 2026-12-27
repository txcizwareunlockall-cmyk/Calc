// Counts how many times each game is opened, for the Most visited board. Stores a game, a day and a number. Nothing about who.
const SLUGS = new Set(/*SLUGS*/), seen = new Map();
export default {
  async fetch(q, env, ctx) {
    const u = new URL(q.url);
    if (u.pathname === '/api/play' && q.method === 'POST') {
      const g = u.searchParams.get('g'), from = q.headers.get('origin'), done = () => new Response(null, { status: 204 });
      if (!SLUGS.has(g) || from !== u.origin) return done();
      // the same visitor hammering one game counts once every ten minutes. Kept in memory only, never saved
      const k = q.headers.get('cf-connecting-ip') + g, t = Date.now(); if (t - (seen.get(k) || 0) < 6e5) return done(); if (seen.size > 5000) seen.clear(); seen.set(k, t);
      ctx.waitUntil(env.DB.prepare('INSERT INTO plays(slug,day,n) VALUES(?1,?2,1) ON CONFLICT(slug,day) DO UPDATE SET n=n+1').bind(g, Math.floor(t / 864e5)).run());
      return done();
    }
    if (u.pathname === '/api/top') {
      const key = new Request(u.origin + '/api/top'), hit = await caches.default.match(key); if (hit) return hit;
      const { results } = await env.DB.prepare('SELECT slug, SUM(n) AS n FROM plays WHERE day > ?1 GROUP BY slug ORDER BY n DESC, slug LIMIT 12').bind(Math.floor(Date.now() / 864e5) - 30).all();
      const r = Response.json(results.map(x => [x.slug, x.n]), { headers: { 'Cache-Control': 'public, max-age=60' } }); ctx.waitUntil(caches.default.put(key, r.clone())); return r;
    }
    return env.ASSETS.fetch(q);
  }
};
