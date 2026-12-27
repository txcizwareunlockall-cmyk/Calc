// Visitor and game totals. Sends plain facts ("someone new opened the home page", "a game of Plughole lasted 90 seconds"), never a name, number or id for the person.
// What it needs to remember (the last day you visited, the last level counted) stays in this browser. Off for anyone whose browser asks not to be tracked.
window.COUNT = (() => {
  const root = document.body.dataset.root, day = () => Math.floor((Date.now() + 36e6) / 864e5), nil = { start() { }, stop() { } };
  let L; try { L = localStorage; if (L.site_me || navigator.globalPrivacyControl || navigator.doNotTrack === '1' || !location.protocol.startsWith('http')) return nil } catch { return nil }
  const send = o => { try { navigator.sendBeacon?.(root + 'api/n', JSON.stringify(o)) } catch { } };
  // the visit: only the first page of the day counts as a visitor
  try {
    const last = +L.site_seen || 0, d = day(), w = Math.min(screen.width, screen.height); let from = ''; try { const h = new URL(document.referrer).hostname; if (h && h !== location.hostname) from = h } catch { }
    send({ t: 'view', p: document.body.dataset.game ? 'play/' + document.body.dataset.game : document.body.dataset.page || '404', v: last === d ? 0 : last ? 2 : 1, d: matchMedia('(pointer:coarse)').matches ? w < 600 ? 'phone' : 'tablet' : 'computer', r: from });
    L.site_seen = d;
  } catch { }
  // a game: how long it was on screen, and the level they were up to when they left it
  let g = null, t0 = 0, ms = 0, told = false;
  const level = () => { try { return Math.floor(JSON.parse(L.getItem(g.save)).level) || 0 } catch { return 0 } };
  const tick = () => { if (t0) { ms += Date.now() - t0; t0 = 0 } };
  const report = () => {
    if (!g) return; tick(); const s = Math.min(14400, Math.round(ms / 1000)); if (!s) return; ms = 0; const o = { t: 'end', g: g.slug, s, m: told ? 1 : 0 };
    if (g.save) { const l = level(), k = 'site_lv_' + g.slug, was = +L.getItem(k) || 1; o.l = l; if (l > was) { o.w = was; L.setItem(k, l) } } told = true; send(o);
  };
  document.addEventListener('visibilitychange', () => { if (!g) return; if (document.hidden) report(); else t0 = Date.now() }); addEventListener('pagehide', report); addEventListener('pageshow', e => { if (e.persisted && g && !t0) t0 = Date.now() });
  return {
    start(game) { g = game; ms = 0; told = false; t0 = Date.now(); try { const k = 'site_hit_' + g.slug, t = Date.now(), was = +L.getItem(k) || 0; if (t - was > 18e5) { L.setItem(k, t); navigator.sendBeacon?.(`${root}api/play?g=${g.slug}&f=${!was ? 1 : Math.floor((was + 36e6) / 864e5) < day() ? 2 : 0}`) } } catch { } },
    stop() { report(); g = null; t0 = 0 }
  };
})();
