// The most visited board, and the animations that need a little code.
{
  const G = window.GAMES, B = document.body, root = B.dataset.root, end = B.dataset.end || '', $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, rnd = (a, b) => a + Math.random() * (b - a), COL = ['#ff4b5c', '#ffe12e', '#22c3e6', '#7edb4a', '#ff7ad0', '#ffffff'], url = g => `${root}play/${g.slug}/${end}`, esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  $$('.word i').forEach((e, i) => e.style.setProperty('--n', i));

  // one watcher: 'live' while on screen, 'in' the first time it appears
  const io = new IntersectionObserver(L => { for (const x of L) { const e = x.target; e.classList.toggle('live', x.isIntersecting); if (x.isIntersecting && e.classList.contains('pre')) { e.classList.remove('pre'); e.classList.add('in'); e.fx?.() } } }, { rootMargin: '0px 0px -8% 0px' });
  const watch = (e, pre) => { if (!e) return; e.classList.add('fxs'); if (pre && !calm) { e.classList.add('pre'); if (e.getBoundingClientRect().bottom < 0) e.classList.remove('pre') } io.observe(e) };

  // bursts of bits, drawn on one canvas that goes away when it's empty
  let cv = null, P = [], last = 0;
  const loop = t => { const c = cv.getContext('2d'), dt = Math.min(.04, (t - last) / 1000 || .016); last = t; c.clearRect(0, 0, cv.width, cv.height); P = P.filter(p => (p.t += dt) < p.l);
    for (const p of P) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; const k = 1 - p.t / p.l; c.save(); c.translate(p.x * cv.k, p.y * cv.k); c.scale(cv.k, cv.k); c.globalAlpha = Math.min(1, k * 2.200); if (p.ring) { c.strokeStyle = p.c; c.lineWidth = 7 * k; c.beginPath(); c.arc(0, 0, p.r + (1 - k * k) * p.ring, 0, 7); c.stroke() } else { c.rotate(p.a); c.fillStyle = p.c; c.strokeStyle = '#22104a'; c.lineWidth = 2.500; c.beginPath(); if (p.star) { for (let i = 0; i < 10; i++) { const a = i * .6283 - 1.571, r = i % 2 ? p.r * .48 : p.r; c.lineTo(Math.cos(a) * r, Math.sin(a) * r) } c.closePath() } else c.rect(-p.r * .7, -p.r * .45 * Math.abs(Math.cos(p.a * 1.7)) - 1, p.r * 1.4, p.r * .9 * Math.abs(Math.cos(p.a * 1.7)) + 2); c.fill(); c.stroke() } c.restore() }
    if (P.length) requestAnimationFrame(loop); else { cv.remove(); cv = null } };
  const burst = (x, y, n = 16, pw = 1) => { if (calm) return; if (!cv) { cv = document.createElement('canvas'); cv.className = 'fly'; cv.k = Math.min(2, devicePixelRatio); cv.width = innerWidth * cv.k; cv.height = innerHeight * cv.k; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; B.append(cv); last = performance.now(); requestAnimationFrame(loop) }
    P.push({ x, y, vx: 0, vy: 0, g: 0, t: 0, l: .45, a: 0, va: 0, ring: 50 * pw, r: 8, c: '#fff' }); for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(130, 430) * pw; P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130 * pw, g: 900, t: 0, l: rnd(.5, 1.100), a: a, va: rnd(-12, 12), r: rnd(6, 12), c: COL[i % 6], star: i % 3 === 0 }) } };
  addEventListener('click', e => { if (!e.clientX && !e.clientY || e.target.closest('input,.rag canvas')) return; const big = e.target.closest('.game,.btn,.next a,.parade a'); burst(e.clientX, e.clientY, big ? 22 : 6, big ? 1 : .5) }, true);

  // headings
  if (!calm) for (const h of $$('main h2')) { if (h.closest('.say,.info,.page,.case,.mv') || h.children.length) continue; const t = h.textContent; let n = 0; h.setAttribute('aria-label', t); h.innerHTML = t.split(' ').map(w => `<span aria-hidden="true" style="display:inline-block;white-space:nowrap">${[...w].map(l => `<s style="--n:${n++}">${esc(l)}</s>`).join('')}</span>`).join(' '); h.classList.add('fxh'); watch(h, 1) }

  // bands: dealt like cards, with toys floating behind
  const TOY = ['<circle cx="24" cy="24" r="19"/><circle cx="24" cy="24" r="11" fill="none"/>', '<path d="M24 4l6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z"/>', '<path d="M28 3L9 27h12l-3 18 21-26H26z"/>', '<path d="M24 42C-6 22 12-2 24 13 36-2 54 22 24 42z"/>', '<path d="M18 5h12v13h13v12H30v13H18V30H5V18h13z"/>'];
  for (const b of $$('.band')) { watch(b); if (calm) continue; const r = $('.rail', b); if (r) { [...r.children].forEach((l, i) => l.style.setProperty('--n', Math.min(i, 7))); watch(r, 1) } const d = document.createElement('div'); d.className = 'toys'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = [0, 1, 2, 3, 4, 5].map(i => `<svg viewBox="0 0 48 48" fill="${COL[(i + 1) % 6]}" stroke="#22104a" stroke-width="3" stroke-linejoin="round" style="--w:${rnd(38, 78) | 0}px;--x:${(i * 17 + rnd(0, 9)) | 0}%;--y:${rnd(4, 78) | 0}%;--d:${rnd(4, 8).toFixed(1)}s;--l:-${rnd(0, 6).toFixed(1)}s">${TOY[i % 5]}</svg>`).join(''); b.prepend(d) }
  for (const s of ['.tape', '.parade', '.bento', '.trophy', '.stage', '.rag']) $$(s).forEach(e => watch(e));
  { const t = $('.trophy .bar2 i'); if (t && !calm) { const w = t.style.width; t.style.width = 0; setTimeout(() => t.style.width = w, 500) } }

  // tiles lean into the scroll like jelly, then wobble back. Only the ones on screen
  if (!calm) { const seen = new Set(), so = new IntersectionObserver(L => L.forEach(x => { const a = x.target.firstElementChild; if (x.isIntersecting) seen.add(a); else { seen.delete(a); a.style.rotate = a.style.scale = '' } })); $$('li[data-slug],li[data-lucky]').forEach(l => so.observe(l));
    let y = scrollY, v = 0, p = 0, run = 0, i = 0; const step = () => { const ny = scrollY, d = Math.max(-60, Math.min(60, ny - y)); y = ny; v += (d * .16 - p) * .16; v *= .82; p += v; if (Math.abs(p) < .05 && Math.abs(v) < .05 && !d) { run = 0; seen.forEach(a => a.style.rotate = a.style.scale = ''); return } i = 0; for (const a of seen) { a.style.rotate = (p * (i++ % 2 ? .55 : -.55)).toFixed(2) + 'deg'; a.style.scale = `${(1 - Math.abs(p) * .006).toFixed(3)} ${(1 + Math.abs(p) * .012).toFixed(3)}` } requestAnimationFrame(step) };
    addEventListener('scroll', () => { if (!run && seen.size < 40) { run = 1; y = scrollY; requestAnimationFrame(step) } }, { passive: true });
    // a glint on something you can see, every so often
    setInterval(() => { const L = [...seen]; if (document.hidden || !L.length) return; const a = L[Math.random() * L.length | 0]; a.classList.add('glint'); setTimeout(() => a.classList.remove('glint'), 950) }, 1100);
    if (matchMedia('(hover:hover)').matches) document.addEventListener('pointermove', e => { const a = e.target.closest?.('.game .art'); if (!a) return; const r = a.getBoundingClientRect(), x = (e.clientX - r.x) / r.width - .5, q = (e.clientY - r.y) / r.height - .5; a.style.transform = `perspective(520px) translateY(-6px) rotateY(${x * 30}deg) rotateX(${-q * 30}deg) scale(1.08)`; a.style.transitionDuration = '.08s'; a.onpointerleave = () => { a.style.transform = a.style.transitionDuration = '' } }) }

  // Surprise me
  if (!calm) $$('.lucky').forEach(b => b.addEventListener('click', e => { e.stopImmediatePropagation(); e.preventDefault(); if ($('.reel')) return; const L = G.filter(g => !g.note && g.slug !== B.dataset.game).sort(() => Math.random() - .5).slice(0, 15), g = L[14], r = document.createElement('div'); r.className = 'reel'; r.innerHTML = `<div class="win"><div class="strip">${L.map(g => `<img src="${root}${g.tile}" alt="">`).join('')}</div></div><p role="status">Round we go</p>`; B.append(r);
    const s = $('.strip', r), h = $('.win', r).clientHeight, a = s.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-h * 14.2}px)`, offset: .9 }, { transform: `translateY(${-h * 14}px)` }], { duration: 2100, easing: 'cubic-bezier(.15,.55,.25,1)', fill: 'forwards' });
    const gone = () => { location.href = url(g); setTimeout(() => r.remove(), 2500) }; a.onfinish = () => { r.classList.add('hit'); $('p', r).textContent = g.name; navigator.vibrate?.(40); burst(innerWidth / 2, innerHeight / 2 - 30, 60, 1.700); setTimeout(gone, 850) } }, true));

  // the parade
  const par = $('.parade'); if (par && !calm) { const L = G.filter(g => !g.note).sort(() => Math.random() - .5).slice(0, 14), h = k => L.map((g, i) => `<a href="${url(g)}" style="--n:${i}"${k ? ' aria-hidden="true" tabindex="-1"' : ''}><img src="${root}${g.tile}" alt="${esc(g.name)}" width="58" height="58" loading="lazy"></a>`).join(''); par.innerHTML = `<div>${h(0)}${h(1)}</div>` }

  // Most visited: real numbers from everybody who plays, counted for the last 30 days
  const mv = $('.mv'); if (mv && location.protocol.startsWith('http')) fetch(root + 'api/top').then(r => r.ok && /json/.test(r.headers.get('content-type')) ? r.json() : Promise.reject()).then(T => {
    const L = T.map(([s, n]) => [G.find(g => g.slug === s), n]).filter(x => x[0]).slice(0, 9), say = n => `${n.toLocaleString('en')} ${n === 1 ? 'play' : 'plays'}`;
    const crown = '<svg class="crown" viewBox="0 0 64 48" aria-hidden="true"><path d="M6 42L3 12l15 12L32 4l14 20 15-12-3 30z" fill="#ffe12e" stroke="#22104a" stroke-width="5" stroke-linejoin="round"/><circle cx="32" cy="31" r="4" fill="#ff4b5c"/></svg>';
    $('.pod', mv).innerHTML = [0, 1, 2].map(i => { const x = L[i]; return `<li${x ? ` data-slug="${x[0].slug}"` : ''}>${i ? '' : crown}${x ? `<a class="game" href="${url(x[0])}"><span class="art"><img src="${root}${x[0].tile}" alt="${esc(x[0].name)}" width="400" height="400"></span></a>` : '<span class="blank" aria-hidden="true">?</span>'}<div class="step"><b>${i + 1}</b><span data-n="${x ? x[1] : ''}">${x ? say(x[1]) : 'Up for grabs'}</span></div></li>` }).join('');
    $('.next', mv).innerHTML = L.slice(3).map(([g, n], i) => `<li style="--n:${i}"><a href="${url(g)}"><b>${i + 4}</b><img src="${root}${g.tile}" alt="" width="54" height="54" loading="lazy"><span>${esc(g.name)}</span><small>${say(n)}</small></a></li>`).join('');
    if (L.length < 3) $('header p', mv).textContent = 'The board’s wide open. Play something and put it up here.'; mv.hidden = false; watch(mv);
    const pod = $('.pod', mv); pod.fx = () => { setTimeout(() => { const r = pod.children[0].getBoundingClientRect(); if (L.length) burst(r.x + r.width / 2, r.y + 20, 40, 1.300) }, 900); $$('[data-n]', pod).forEach(e => { const n = +e.dataset.n; if (!n || n < 4) return; const t0 = performance.now(), f = t => { const k = Math.min(1, (t - t0) / 1300); e.textContent = say(Math.round(n * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(f) }; requestAnimationFrame(f) }) };
    watch(pod, 1); watch($('.next', mv), 1) }).catch(() => { });
}
