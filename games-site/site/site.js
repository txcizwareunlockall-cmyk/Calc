// Search, favourites, recently played, today's pick and the game window. Everything stays in this browser.
{
  const G = window.GAMES, root = document.body.dataset.root, end = document.body.dataset.end || '';
  const $ = (s, el = document) => el.querySelector(s), get = k => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : [] } catch { return [] } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } };
  const url = g => `${root}play/${g.slug}/${end}`, bySlug = s => G.find(g => g.slug === s), plain = t => t.toLowerCase().replace(/[^a-z0-9]/g, '');
  const level = g => { if (!g.save) return ''; try { const n = JSON.parse(localStorage.getItem(g.save)).level; return n > 1 ? `Level ${n}` : '' } catch { return '' } };
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e };
  const tile = g => { const a = el('a', { className: 'game', href: url(g) }, el('img', { src: root + g.tile, alt: '', width: 400, height: 400 }), g.name), l = level(g); if (l) a.append(el('small', { textContent: l })); const li = el('li', {}, a); li.dataset.slug = g.slug; return li };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, top = $('.top');

  // search
  const box = $('.find input'), hits = $('.hits'); let at = -1;
  const show = () => { const q = plain(box.value); at = -1; hits.hidden = !q; if (!q) return; const whole = g => g.words.toLowerCase().split(/[^a-z0-9]+/).filter(w => w === q || w === q + 's').length, score = g => g.name.toLowerCase().split(/[^a-z0-9]+/).includes(q) ? -1 : plain(g.name).startsWith(q) ? 0 : whole(g) ? 1.9 - Math.min(9, whole(g)) / 10 : plain(g.name).includes(q) ? 2 : plain(g.words).includes(q) ? 3 : 9, list = G.filter(g => score(g) < 9).sort((a, b) => score(a) - score(b)).slice(0, 8);
    hits.replaceChildren(...list.length ? list.map(g => el('a', { href: url(g) }, el('img', { src: root + g.tile, alt: '' }), g.name)) : [el('p', { textContent: 'No game matches that. Try "cars", "goo" or "punch".' })]) };
  box.addEventListener('input', show); box.addEventListener('focus', show);
  box.addEventListener('keydown', e => { const L = [...hits.querySelectorAll('a')]; if (e.key === 'Escape') { hits.hidden = true } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!L.length) return; at = (at + (e.key === 'ArrowDown' ? 1 : -1) + L.length) % L.length; L.forEach((a, i) => a.classList.toggle('on', i === at)); L[at].scrollIntoView({ block: 'nearest' }) } });
  $('.find').addEventListener('submit', e => { e.preventDefault(); const L = hits.querySelectorAll('a'); if (!hits.hidden && L.length) location.href = L[Math.max(0, at)].href });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.find')) hits.hidden = true });

  // the slim menu: search opens over it on phones, and it slides away while you scroll down
  const seek = on => { top.classList.toggle('seek', on); if (on) box.focus(); else { box.value = ''; hits.hidden = true } };
  $('.open').addEventListener('click', () => seek(true)); $('.shut').addEventListener('click', () => { seek(false); $('.open').focus() });
  box.addEventListener('keydown', e => { if (e.key === 'Escape' && top.classList.contains('seek')) { seek(false); $('.open').focus() } });
  let was = scrollY; addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - was) < 8) return; top.classList.toggle('up', y > was && y > 120 && !top.contains(document.activeElement)); was = y }, { passive: true });
  top.addEventListener('focusin', () => top.classList.remove('up'));

  // shelves of the player's own games
  const fill = (id, slugs) => { const s = document.getElementById(id); if (!s) return; const L = slugs.map(bySlug).filter(Boolean); s.hidden = !L.length; $('.grid', s).replaceChildren(...L.map(tile)); return L.length };
  const shelves = () => { const home = !!$('.home'); const r = fill('recent', get('site_recent').slice(0, home ? (innerWidth < 620 ? 3 : innerWidth < 1000 ? 5 : 7) : 14)), f = fill('favs', get('site_favs')), none = $('#none'); if (none) none.hidden = !!(r || f) };
  shelves(); addEventListener('pageshow', shelves);

  // today's pick: the same game for everyone, a new one each day. It gets the big spot in the grid.
  const list = $('#games .grid'); let big = null;
  if (list) { const L = G.filter(g => !g.note), d = new Date(), g = L[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % L.length]; big = $(`[data-slug="${g.slug}"]`, list); big.classList.add('big'); $('a', big).append(el('span', { textContent: "Today's pick" })); list.prepend(big) }

  // picking a type: the ones that stay slide to their new places, the rest leave
  if (list) { const bar = $('.pick'), pill = $('i', bar), items = [...list.children], spring = 'cubic-bezier(.3,1.25,.5,1)';
    const slide = b => { pill.style.setProperty('--c', b.style.getPropertyValue('--c')); pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft}px)` };
    const on = () => $('[aria-pressed=true]', bar); slide(on()); document.fonts?.ready.then(() => slide(on())); addEventListener('resize', () => slide(on()));
    bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b === on()) return; on().setAttribute('aria-pressed', 'false'); b.setAttribute('aria-pressed', 'true'); slide(b); bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
      const c = b.dataset.cat, before = new Map(items.filter(i => !i.hidden).map(i => [i, i.getBoundingClientRect()])); for (const i of items) { i.classList.remove('wait', 'land'); i.hidden = !!c && !(i.dataset.cats || '').split(' ').includes(c) } big.classList.toggle('big', !c); $('span', big).hidden = !!c;
      const t = bar.getBoundingClientRect().top; if (t < 62) scrollBy({ top: t - 62, behavior: calm ? 'auto' : 'smooth' }); // keep the buttons clear of the menu
      if (calm) return; items.filter(i => !i.hidden).forEach((i, k) => { const o = before.get(i), r = i.getBoundingClientRect(); if (o) i.animate([{ transformOrigin: '0 0', transform: `translate(${o.left - r.left}px,${o.top - r.top}px) scale(${o.width / r.width})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 460, easing: spring }); else i.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 60 + k * 18, easing: spring, fill: 'backwards' }) }) }) }

  // tiles drop onto the page the first time they come into view, and tilt towards the mouse
  if (!calm && 'IntersectionObserver' in window) { let q = 0, t0 = 0; const io = new IntersectionObserver(L => { const now = performance.now(); if (now - t0 > 200) q = 0; t0 = now; for (const x of L) if (x.isIntersecting) { const i = x.target; io.unobserve(i); if (!i.classList.contains('wait')) continue; i.classList.replace('wait', 'land'); i.style.animationDelay = Math.min(q++, 12) * 45 + 'ms'; i.addEventListener('animationend', () => i.classList.remove('land'), { once: true }) } }, { rootMargin: '0px 0px -20px' });
    document.querySelectorAll('.grid>li').forEach(i => { i.classList.add('wait'); io.observe(i) }) }
  if (!calm && matchMedia('(hover:hover)').matches) for (const [ev, f] of [['pointermove', (a, e) => { const r = a.getBoundingClientRect(); a.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 30 + 'deg'); a.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 30 + 'deg'); a.style.setProperty('--z', 1.06) }], ['pointerout', (a, e) => { if (!a.contains(e.relatedTarget)) for (const k of ['--rx', '--ry', '--z']) a.style.removeProperty(k) }]]) document.addEventListener(ev, e => { const a = e.target.closest?.('.game'); if (a) f(a, e) });

  // the picture you tap grows into the game page, and shrinks back when you return
  const lend = i => { if (i) i.style.viewTransitionName = 'game' };
  document.addEventListener('click', e => { const a = e.target.closest?.('.game[href],.toy'); if (!a || e.defaultPrevented) return; const c = $('.box .cover'); if (c) c.style.viewTransitionName = 'none'; lend($('img', a)) });
  for (const n of ['pagereveal', 'pageswap']) addEventListener(n, e => { const v = e.viewTransition; if (v) for (const p of [v.ready, v.finished, v.updateCallbackDone]) p?.catch(() => { }) }); // a skipped animation isn't an error
  addEventListener('pagereveal', e => { const f = window.navigation?.activation?.from?.url, s = e.viewTransition && f && /\/play\/([^/]+)\//.exec(f)?.[1]; if (s && !document.body.dataset.game) { const i = $(`.grid>li[data-slug="${s}"]:not([hidden]) img`); if (i) { i.closest('li').classList.remove('wait'); lend(i); e.viewTransition.finished.catch(() => { }).then(() => i.style.viewTransitionName = '') } } });
  addEventListener('pageshow', e => { if (e.persisted) document.querySelectorAll('[style*=view-transition-name]').forEach(i => { i.style.viewTransitionName = '' }) });

  document.querySelectorAll('.lucky').forEach(b => b.addEventListener('click', () => { const L = G.filter(g => !g.note && g.slug !== document.body.dataset.game), g = L[Math.floor(Math.random() * L.length)]; b.classList.add('roll'); setTimeout(() => location.href = url(g), calm ? 0 : 420) }));

  // the game page
  const me = bySlug(document.body.dataset.game);
  if (me) {
    const boxEl = $('.box'), go = $('.go'), fav = $('.fav'), html = document.documentElement; let frame = null;
    const paint = () => { const on = get('site_favs').includes(me.slug); fav.setAttribute('aria-pressed', on); $('span', fav).textContent = on ? 'In your games' : 'Add to your games' };
    paint(); fav.addEventListener('click', () => { const L = get('site_favs'); put('site_favs', L.includes(me.slug) ? L.filter(s => s !== me.slug) : [me.slug, ...L]); paint(); if (L.includes(me.slug) || calm) return;
      fav.classList.add('pop'); setTimeout(() => fav.classList.remove('pop'), 180); const r = $('svg', fav).getBoundingClientRect(); for (let i = 0; i < 14; i++) { const b = el('i', { className: 'bit' }), a = i / 14 * 6.28, d = 46 + Math.random() * 44; b.style.cssText = `left:${r.x + 6}px;top:${r.y + 6}px;background:${['#d1263f', '#ffc91f', '#45bdf5', '#6a3fd1'][i % 4]}`; document.body.append(b); b.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) rotate(${d * 5}deg) scale(.3)`, opacity: 0 }], { duration: 620 + Math.random() * 260, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => b.remove() } });
    const fill2 = on => { const r = boxEl.getBoundingClientRect(); html.classList.toggle('full', on); if (on) $('.bar button').focus({ preventScroll: true }); if (on && !calm) boxEl.animate([{ clipPath: `inset(${r.top}px ${innerWidth - r.right}px ${Math.max(0, innerHeight - r.bottom)}px ${r.left}px round 18px)` }, { clipPath: 'inset(0 round 0)' }], { duration: 380, easing: 'cubic-bezier(.3,.9,.3,1)' }) };
    const start = () => { if (!frame) { frame = el('iframe', { src: `${root}games/${me.slug}/${end}`, title: me.name, allow: 'fullscreen; autoplay' }); go.hidden = $('.cover').hidden = true; boxEl.append(frame); frame.addEventListener('load', () => frame?.focus()); put('site_recent', [me.slug, ...get('site_recent').filter(s => s !== me.slug)].slice(0, 14)) } $('.wide').hidden = false; if (innerWidth < 760 || innerHeight < 520) fill2(true) };
    const stop = () => { fill2(false); frame?.remove(); frame = null; go.hidden = $('.cover').hidden = false; $('.wide').hidden = true; go.focus({ preventScroll: true }) };
    go.addEventListener('click', e => { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); start() });
    $('.bar button').addEventListener('click', () => innerWidth < 760 || innerHeight < 520 ? stop() : fill2(false));
    $('.wide').addEventListener('click', () => { const p = boxEl.requestFullscreen?.(); if (p) p.then(() => frame?.focus()).catch(() => fill2(true)); else fill2(true) });
  }
}
