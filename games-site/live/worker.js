// The website's counters. Everything is a running total per Brisbane day (how many visitors, how many plays). No addresses, ids or per-person records are saved.
const SLUGS = new Set(/*SLUGS*/), PAGES = new Set(['home', 'my-games', 'parents', 'credits', '404', 'smash', 'quick', 'puzzle', 'chill']), STEPS = [2, 3, 5, 10, 20, 50, 100], seen = new Map(), busy = new Map();
const today = t => Math.floor((t + 36e6) / 864e5), int = (v, max) => Math.max(0, Math.min(max, Math.floor(+v) || 0));
const up = (env, day, kind, k = '', n = 1) => env.DB.prepare('INSERT INTO stats(day,kind,k,n) VALUES(?1,?2,?3,?4) ON CONFLICT(day,kind,k) DO UPDATE SET n=n+?4').bind(day, kind, k, n);
const same = async (a, b) => { const h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), [x, y] = await Promise.all([h(a), h(b)]); let d = 0; for (let i = 0; i < 32; i++) d |= x[i] ^ y[i]; return !d };
export default {
  async fetch(q, env, ctx) {
    const u = new URL(q.url), t = Date.now(), day = today(t), done = () => new Response(null, { status: 204 });
    if (q.method === 'POST' && (u.pathname === '/api/play' || u.pathname === '/api/n')) {
      if (q.headers.get('origin') !== u.origin || /bot|crawl|spider|preview|headless/i.test(q.headers.get('user-agent') || '')) return done();
      // someone hammering the counter stops counting. Kept in memory only, never saved
      const ip = q.headers.get('cf-connecting-ip'), m = Math.floor(t / 6e4), b = busy.get(ip); if (busy.size > 5000) busy.clear(); if (b && b[0] === m) { if (++b[1] > 60) return done() } else busy.set(ip, [m, 1]);
      if (u.pathname === '/api/play') {
        const g = u.searchParams.get('g'), f = u.searchParams.get('f'), k = ip + g; if (!SLUGS.has(g)) return done();
        if (t - (seen.get(k) || 0) < 6e5) return done(); if (seen.size > 5000) seen.clear(); seen.set(k, t);
        const L = [env.DB.prepare('INSERT INTO plays(slug,day,n) VALUES(?1,?2,1) ON CONFLICT(slug,day) DO UPDATE SET n=n+1').bind(g, day)]; if (f === '1') L.push(up(env, day, 'first', g)); if (f === '2') L.push(up(env, day, 'again', g));
        ctx.waitUntil(env.DB.batch(L)); return done();
      }
      let o; try { const s = await q.text(); if (s.length > 600) return done(); o = JSON.parse(s) } catch { return done() } if (!o || typeof o !== 'object') return done();
      const L = [];
      if (o.t === 'view') {
        const p = String(o.p); if (!PAGES.has(p) && !(p.startsWith('play/') && SLUGS.has(p.slice(5)))) return done(); L.push(up(env, day, 'page', p));
        if (o.v === 1 || o.v === 2) { L.push(up(env, day, o.v === 1 ? 'new' : 'back')); L.push(up(env, day, 'hour', String(Math.floor((t + 36e6) / 36e5) % 24))); L.push(up(env, day, 'country', /^[A-Z]{2}$/.test(q.cf?.country) ? q.cf.country : '??')); if (['phone', 'tablet', 'computer'].includes(o.d)) L.push(up(env, day, 'device', o.d)); const r = String(o.r || '').toLowerCase().replace(/^www\./, ''); L.push(up(env, day, 'from', /^[a-z0-9.-]{3,60}$/.test(r) ? r : 'direct')) }
      } else if (o.t === 'end' && SLUGS.has(o.g)) {
        const s = int(o.s, 14400), l = int(o.l, 9999), w = int(o.w, 9999); L.push(up(env, day, 'secs', o.g, s));
        if (!o.m) { L.push(up(env, day, 'ends', o.g)); if (s < 30) L.push(up(env, day, 'short', o.g)); if (l) L.push(up(env, day, 'quit', `${o.g}|${l}`)) }
        if (w && l > w) for (const x of STEPS) if (x > w && x <= l) L.push(up(env, day, 'reach', `${o.g}|${x}`));
      }
      if (L.length) ctx.waitUntil(env.DB.batch(L)); return done();
    }
    if (u.pathname === '/api/top') {
      const key = new Request(u.origin + '/api/top'), hit = await caches.default.match(key); if (hit) return hit;
      const { results } = await env.DB.prepare('SELECT slug, SUM(n) AS n FROM plays WHERE day > ?1 GROUP BY slug ORDER BY n DESC, slug LIMIT 12').bind(day - 30).all();
      const r = Response.json(results.map(x => [x.slug, x.n]), { headers: { 'Cache-Control': 'public, max-age=60' } }); ctx.waitUntil(caches.default.put(key, r.clone())); return r;
    }
    if (u.pathname === '/api/stats') { // the owner's page. Nothing comes back without the key
      const k = (q.headers.get('authorization') || '').replace(/^Bearer /, ''); if (!env.STATS_KEY || !k || !await same(k, env.STATS_KEY)) return new Response('Not found', { status: 404 });
      const from = day - (int(u.searchParams.get('days'), 3650) || 7) + 1, [a, b, c] = await env.DB.batch([
        env.DB.prepare('SELECT kind, k, SUM(n) AS n FROM stats WHERE day >= ?1 GROUP BY kind, k').bind(from),
        env.DB.prepare("SELECT day, kind, SUM(n) AS n FROM stats WHERE day >= ?1 AND kind IN ('new','back') GROUP BY day, kind").bind(from),
        env.DB.prepare('SELECT day, slug, SUM(n) AS n FROM plays WHERE day >= ?1 GROUP BY day, slug').bind(from)]);
      return Response.json({ day, from, totals: a.results, days: b.results, plays: c.results }, { headers: { 'Cache-Control': 'no-store' } });
    }
    return env.ASSETS.fetch(q);
  }
};
