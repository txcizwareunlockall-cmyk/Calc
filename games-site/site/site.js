// Search, favourites, recently played, today's pick and the game window. Everything stays in this browser.
{
  const G = window.GAMES, root = document.body.dataset.root, end = document.body.dataset.end || '';
  const $ = (s, el = document) => el.querySelector(s), get = k => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : [] } catch { return [] } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } };
  const url = g => `${root}play/${g.slug}/${end}`, bySlug = s => G.find(g => g.slug === s), plain = t => t.toLowerCase().replace(/[^a-z0-9]/g, '');
  const level = g => { if (!g.save) return ''; try { const n = JSON.parse(localStorage.getItem(g.save)).level; return n > 1 ? `Level ${n}` : '' } catch { return '' } };
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e };
  const tile = g => { const a = el('a', { className: 'game', href: url(g) }, el('span', { className: 'art' }, el('img', { src: root + g.tile, alt: g.name, width: 400, height: 400 }))), l = level(g); if (l) a.append(el('small', { textContent: l })); const li = el('li', {}, a); li.dataset.slug = g.slug; return li };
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
  // Trophy shelf: adds up the stars from every game saved on this device
  const RANKS = [[0, 'Passer-by'], [10, 'Regular'], [40, 'Button basher'], [100, 'Coin hoarder'], [220, 'Arcade goblin'], [450, 'Cabinet king'], [900, 'Wobble royalty']];
  const trophies = () => { const box = $('.trophy'); if (!box) return; let stars = 0, wins = 0, tried = 0, best = ['', 0], streak = 0, full = 0;
    for (const g of GAMES) { let d; try { d = g.save && JSON.parse(localStorage.getItem(g.save)) } catch (e) { } if (!d || typeof d !== 'object') continue; const S = Object.values(d.stars && typeof d.stars === 'object' ? d.stars : {}).filter(n => n > 0), w = S.length; if (!w && !(d.level > 1)) continue; tried++; wins += w; const n = S.reduce((a, b) => a + b, 0); stars += n; if (n > best[1]) best = [g.name, n]; streak = Math.max(streak, d.stats?.topStreak || 0); if (w > 9 && S.every(x => x > 2)) full++ }
    if (!tried) return; let i = 0; while (RANKS[i + 1] && stars >= RANKS[i + 1][0]) i++; const next = RANKS[i + 1], from = RANKS[i][0], T = [['First win', wins > 0, '#7edb4a'], ['5 games tried', tried > 4, '#22c3e6'], ['3 wins in a row', streak > 2, '#ff4b5c'], ['50 stars', stars > 49, '#ffd02e'], ['20 games tried', tried > 19, '#6b2fd6'], ['10 wins in a row', streak > 9, '#ff8a1f'], ['A perfect ten', full > 0, '#ff7ad0'], ['Half the arcade', tried >= GAMES.length / 2, '#22c3e6'], ['500 stars', stars > 499, '#ffd02e'], ['The whole lot', tried >= GAMES.length - 2, '#7edb4a']], left = T.filter(t => !t[1]), show = box.classList.contains('all') ? T : [...T.filter(t => t[1]).slice(-3), ...left.slice(0, 2)];
    const cup = (on, c) => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 6h24v12a12 12 0 0 1-24 0z" fill="${on ? c : '#0002'}" stroke="currentColor" stroke-width="3.500" stroke-linejoin="round"/><path d="M12 10H5c0 8 3 11 8 12M36 10h7c0 8-3 11-8 12M24 30v7M15 42h18" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/></svg>`;
    $('.case', box).innerHTML = `<div class="rank"><h2>${RANKS[i][1]}</h2><p><b>${stars.toLocaleString('en')}</b> stars from ${tried} of ${GAMES.length} games${best[0] ? `. Best: ${best[0].replace(/[<&]/g, '')}` : ''}</p><div class="bar2"><i style="width:${next ? Math.max(4, Math.round((stars - from) / (next[0] - from) * 100)) : 100}%"></i></div><small>${next ? `${next[0] - stars} more stars to become ${/^[AEIOU]/.test(next[1]) ? 'an' : 'a'} ${next[1].toLowerCase()}`.replace('a wobble royalty', 'wobble royalty') : 'Top of the pile'}</small></div><ul class="cups">${show.map(t => `<li class="${t[1] ? 'got' : ''}">${cup(t[1], t[2])}<span>${t[0]}</span></li>`).join('')}</ul>`; box.hidden = false };
  const shelves = () => { const home = !!$('.home'); const r = fill('recent', get('site_recent').slice(0, home ? (innerWidth < 620 ? 3 : innerWidth < 1000 ? 5 : 7) : 14)), f = fill('favs', get('site_favs')), none = $('#none'); if (none) none.hidden = !!(r || f) };
  trophies(); shelves(); addEventListener('pageshow', shelves);

  // today's pick: the big spot goes to a different favourite each day, the same one for everybody
  const list = $('#games .grid'), bento = $('.bento');
  if (bento) { const L = [...bento.querySelectorAll('[data-slug]')], d = new Date(), n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % L.length, b = L[n]; L[0].classList.remove('big'); b.classList.add('big'); bento.prepend(b); $('.art', b).append(el('span', { className: 'daily', textContent: "Today's pick" })) }

  // picking a type: the ones that stay slide to their new places, the rest leave
  if (list && $('.pick')) { const bar = $('.pick'), pill = $('i', bar), items = [...list.children], spring = 'cubic-bezier(.3,1.25,.5,1)';
    const slide = b => { pill.style.setProperty('--c', b.style.getPropertyValue('--c')); pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft}px)` };
    const on = () => $('[aria-pressed=true]', bar); slide(on()); document.fonts?.ready.then(() => slide(on())); addEventListener('resize', () => slide(on()));
    bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b === on()) return; on().setAttribute('aria-pressed', 'false'); b.setAttribute('aria-pressed', 'true'); slide(b); bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
      const c = b.dataset.cat, before = new Map(items.filter(i => !i.hidden).map(i => [i, i.getBoundingClientRect()])); for (const i of items) { i.classList.remove('wait', 'land'); i.hidden = !!c && !(i.dataset.cats || '').split(' ').includes(c) }
      const t = bar.getBoundingClientRect().top; if (t < 62) scrollBy({ top: t - 62, behavior: calm ? 'auto' : 'smooth' }); // keep the buttons clear of the menu
      if (calm) return; items.filter(i => !i.hidden).forEach((i, k) => { const o = before.get(i), r = i.getBoundingClientRect(); if (o) i.animate([{ transformOrigin: '0 0', transform: `translate(${o.left - r.left}px,${o.top - r.top}px) scale(${o.width / r.width})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 460, easing: spring }); else i.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 60 + k * 18, easing: spring, fill: 'backwards' }) }) }) }

  // tiles drop onto the page the first time they come into view, and tilt towards the mouse
  if (!calm && 'IntersectionObserver' in window) { let q = 0, t0 = 0; const io = new IntersectionObserver(L => { const now = performance.now(); if (now - t0 > 200) q = 0; t0 = now; for (const x of L) if (x.isIntersecting) { const i = x.target; io.unobserve(i); if (!i.classList.contains('wait')) continue; i.classList.replace('wait', 'land'); i.style.animationDelay = Math.min(q++, 12) * 45 + 'ms'; i.addEventListener('animationend', () => i.classList.remove('land'), { once: true }) } }, { rootMargin: '0px 0px -20px' });
    document.querySelectorAll('.grid>li').forEach(i => { i.classList.add('wait'); io.observe(i) }) }
  // real play on the tiles: on hover with a mouse, and on whichever tile is nearest the middle of a phone screen
  { let cur = null; const clip = Object.fromEntries(G.filter(g => g.clip).map(g => [g.slug, root + g.clip])), stop = () => { const v = cur?.v; cur = null; if (v) { v.classList.remove('on'); setTimeout(() => v.remove(), 300) } };
    const play = li => { if (cur?.li === li) return; stop(); const src = li && clip[li.dataset.slug]; if (!src) return; const v = el('video', { src, muted: true, loop: true, playsInline: true }); v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); cur = { li, v }; $('.art', li).append(v); v.addEventListener('playing', () => v.classList.add('on'), { once: true }); v.play()?.catch(() => { }) };
    if (!calm && !navigator.connection?.saveData) { if (matchMedia('(hover:hover)').matches) { document.addEventListener('pointerover', e => { const li = e.target.closest?.('li[data-slug]'); li ? play(li) : stop() }) }
      else { let t = 0; const look = () => { const y = innerHeight * .5, x = innerWidth / 2; let b = null, d = 260; for (const li of document.querySelectorAll('li[data-slug]')) { const r = li.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue; const q = Math.hypot((r.left + r.right) / 2 - x, ((r.top + r.bottom) / 2 - y) * 1.3); if (q < d) { d = q; b = li } } b ? play(b) : stop() }; addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(look, 260) }, { passive: true, capture: true }); setTimeout(look, 1200) } } }

  // the picture you tap grows into the game page, and shrinks back when you return
  const lend = i => { if (i) i.style.viewTransitionName = 'game' };
  document.addEventListener('click', e => { const a = e.target.closest?.('.game[href]'); if (!a || e.defaultPrevented) return; const c = $('.box .cover'); if (c) c.style.viewTransitionName = 'none'; lend($('img', a)) });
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
      fav.classList.add('pop'); setTimeout(() => fav.classList.remove('pop'), 180); const r = $('svg', fav).getBoundingClientRect(); for (let i = 0; i < 14; i++) { const b = el('i', { className: 'bit' }), a = i / 14 * 6.28, d = 46 + Math.random() * 44; b.style.cssText = `left:${r.x + 6}px;top:${r.y + 6}px;background:${['#ff4b5c', '#ffffff', '#22c3e6', '#6b2fd6'][i % 4]}`; document.body.append(b); b.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) rotate(${d * 5}deg) scale(.3)`, opacity: 0 }], { duration: 620 + Math.random() * 260, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => b.remove() } });
    const fill2 = on => { const r = boxEl.getBoundingClientRect(); html.classList.toggle('full', on); if (on) $('.bar button').focus({ preventScroll: true }); if (on && !calm) boxEl.animate([{ clipPath: `inset(${r.top}px ${innerWidth - r.right}px ${Math.max(0, innerHeight - r.bottom)}px ${r.left}px round 18px)` }, { clipPath: 'inset(0 round 0)' }], { duration: 380, easing: 'cubic-bezier(.3,.9,.3,1)' }) };
    const start = () => { if (!frame) { frame = el('iframe', { src: `${root}games/${me.slug}/${end}`, title: me.name, allow: 'fullscreen; autoplay' }); go.hidden = $('.cover').hidden = $('.blur').hidden = true; boxEl.append(frame); frame.addEventListener('load', () => frame?.focus()); try { const k = 'site_hit_' + me.slug, t = Date.now(); if (location.protocol.startsWith('http') && t - (+localStorage.getItem(k) || 0) > 18e5) { localStorage.setItem(k, t); navigator.sendBeacon?.(root + 'api/play?g=' + me.slug) } } catch { } put('site_recent', [me.slug, ...get('site_recent').filter(s => s !== me.slug)].slice(0, 14)) } $('.wide').hidden = false; if (innerWidth < 760 || innerHeight < 520) fill2(true) };
    const stop = () => { fill2(false); frame?.remove(); frame = null; go.hidden = $('.cover').hidden = $('.blur').hidden = false; $('.wide').hidden = true; go.focus({ preventScroll: true }) };
    go.addEventListener('click', e => { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); start() });
    $('.bar button').addEventListener('click', () => innerWidth < 760 || innerHeight < 520 ? stop() : fill2(false));
    $('.wide').addEventListener('click', () => { const p = boxEl.requestFullscreen?.(); if (p) p.then(() => frame?.focus()).catch(() => fill2(true)); else fill2(true) });
  }
}
