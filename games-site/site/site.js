// Search, favourites, recently played, today's pick and the game window. Everything stays in this browser.
{
  const G = window.GAMES, root = document.body.dataset.root, end = document.body.dataset.end || '';
  const $ = (s, el = document) => el.querySelector(s), get = k => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : [] } catch { return [] } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } };
  const url = g => `${root}play/${g.slug}/${end}`, bySlug = s => G.find(g => g.slug === s), plain = t => t.toLowerCase().replace(/[^a-z0-9]/g, '');
  const level = g => { if (!g.save) return ''; try { const n = JSON.parse(localStorage.getItem(g.save)).level; return n > 1 ? `Level ${n}` : '' } catch { return '' } };
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e };
  const tile = g => { const a = el('a', { className: 'game', href: url(g) }, el('img', { src: root + g.tile, alt: '', width: 400, height: 400 }), g.name), l = level(g); if (l) a.append(el('small', { textContent: l })); return el('li', {}, a) };

  // search
  const box = $('.find input'), hits = $('.hits'); let at = -1;
  const show = () => { const q = plain(box.value); at = -1; hits.hidden = !q; if (!q) return; const score = g => plain(g.name).startsWith(q) ? 0 : plain(g.name).includes(q) ? 1 : plain(g.words).includes(q) ? 2 : 9, list = G.filter(g => score(g) < 9).sort((a, b) => score(a) - score(b)).slice(0, 8);
    hits.replaceChildren(...list.length ? list.map(g => el('a', { href: url(g) }, el('img', { src: root + g.tile, alt: '' }), g.name)) : [el('p', { textContent: 'No game matches that. Try "cars", "goo" or "punch".' })]) };
  box.addEventListener('input', show); box.addEventListener('focus', show);
  box.addEventListener('keydown', e => { const L = [...hits.querySelectorAll('a')]; if (e.key === 'Escape') { hits.hidden = true } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!L.length) return; at = (at + (e.key === 'ArrowDown' ? 1 : -1) + L.length) % L.length; L.forEach((a, i) => a.classList.toggle('on', i === at)); L[at].scrollIntoView({ block: 'nearest' }) } });
  $('.find').addEventListener('submit', e => { e.preventDefault(); const L = hits.querySelectorAll('a'); if (!hits.hidden && L.length) location.href = L[Math.max(0, at)].href });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.find')) hits.hidden = true });

  // shelves of the player's own games
  const fill = (id, slugs) => { const s = document.getElementById(id); if (!s) return; const L = slugs.map(bySlug).filter(Boolean); s.hidden = !L.length; $('.grid', s).replaceChildren(...L.map(tile)); return L.length };
  const shelves = () => { const home = !!$('.home'); const r = fill('recent', get('site_recent').slice(0, home ? 6 : 12)), f = fill('favs', get('site_favs')), none = $('#none'); if (none) none.hidden = !!(r || f) };
  shelves(); addEventListener('pageshow', shelves);

  // today's pick: the same game for everyone, a new one each day
  const pick = $('.window'); if (pick) { const L = G.filter(g => !g.note), d = new Date(), g = L[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % L.length]; pick.href = url(g); $('img', pick).src = root + g.cover; $('img', pick).alt = `${g.name} being played`; $('b', pick).textContent = g.name; $('i', pick).textContent = g.blurb }
  document.querySelectorAll('.lucky').forEach(b => b.addEventListener('click', () => { const L = G.filter(g => !g.note && g.slug !== document.body.dataset.game); location.href = url(L[Math.floor(Math.random() * L.length)]) }));

  // the game page
  const me = bySlug(document.body.dataset.game);
  if (me) {
    const boxEl = $('.box'), go = $('.go'), fav = $('.fav'), html = document.documentElement; let frame = null;
    const paint = () => { const on = get('site_favs').includes(me.slug); fav.setAttribute('aria-pressed', on); $('span', fav).textContent = on ? 'In your games' : 'Add to your games' };
    paint(); fav.addEventListener('click', () => { const L = get('site_favs'); put('site_favs', L.includes(me.slug) ? L.filter(s => s !== me.slug) : [me.slug, ...L]); paint() });
    const big = on => { html.classList.toggle('full', on); if (on) $('.bar button').focus({ preventScroll: true }) };
    const start = () => { if (!frame) { frame = el('iframe', { src: `${root}games/${me.slug}/${end}`, title: me.name, allow: 'fullscreen; autoplay' }); go.hidden = $('.cover').hidden = true; boxEl.append(frame); frame.addEventListener('load', () => frame?.focus()); put('site_recent', [me.slug, ...get('site_recent').filter(s => s !== me.slug)].slice(0, 12)) } $('.wide').hidden = false; if (innerWidth < 760 || innerHeight < 520) big(true) };
    const stop = () => { big(false); frame?.remove(); frame = null; go.hidden = $('.cover').hidden = false; $('.wide').hidden = true; go.focus({ preventScroll: true }) };
    go.addEventListener('click', e => { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); start() });
    $('.bar button').addEventListener('click', () => innerWidth < 760 || innerHeight < 520 ? stop() : big(false));
    $('.wide').addEventListener('click', () => { const p = boxEl.requestFullscreen?.(); if (p) p.then(() => frame?.focus()).catch(() => big(true)); else big(true) });
  }
}
