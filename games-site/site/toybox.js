// The toy box on the home page: the games' icons fall in, pile up, and can be thrown. A tap opens the game.
{
  const box = document.querySelector('.toybox'), M = window.Matter;
  if (box && M) {
    const { Engine, Bodies, Body, Composite, Constraint } = M, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const engine = Engine.create({ enableSleeping: true }), world = engine.world, toys = []; engine.gravity.y = 1.25;
    let W = box.clientWidth, H = box.clientHeight, walls = [], held = null, seen = true, last = 0, left = 0, raf = 0;
    const size = Math.round(Math.max(56, Math.min(96, W * .078))), root = document.body.dataset.root, end = document.body.dataset.end || '';
    // as many toys as make about two rows, a different handful each visit
    const n = Math.min(17, Math.round(W / size * 1.9)), bag = window.GAMES.filter(g => !g.note); for (let i = bag.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [bag[i], bag[k]] = [bag[k], bag[i]] }
    const fence = () => { Composite.remove(world, walls); const o = { isStatic: true, friction: .6 }; walls = [Bodies.rectangle(W / 2, H + 50, W + 400, 100, o), Bodies.rectangle(-50, H / 2 - 400, 100, H + 1400, o), Bodies.rectangle(W + 50, H / 2 - 400, 100, H + 1400, o)]; Composite.add(world, walls) }; fence();
    const draw = () => { for (const t of toys) t.el.style.transform = `translate(${t.body.position.x - size / 2}px,${t.body.position.y - size / 2}px) rotate(${t.body.angle}rad)` };
    const wake = () => { if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick) } };
    const tick = now => { raf = 0; left = Math.min(50, left + now - last); last = now; while (left >= 1000 / 60) { Engine.update(engine, 1000 / 60); left -= 1000 / 60 }
      for (const t of toys) if (t.body.position.y > H + 200 || Math.abs(t.body.position.x - W / 2) > W) { Body.setPosition(t.body, { x: W / 2, y: -size }); Body.setVelocity(t.body, { x: 0, y: 0 }) } // never lose one
      draw(); if (held || toys.length < n || toys.some(t => !t.body.isSleeping)) wake() };
    const add = i => { const g = bag[i], el = Object.assign(document.createElement('a'), { className: 'toy', href: `${root}play/${g.slug}/${end}`, tabIndex: -1, draggable: false, title: g.name }), img = Object.assign(new Image(), { src: root + g.tile, alt: '', draggable: false });
      el.setAttribute('aria-hidden', 'true'); el.style.setProperty('--s', size + 'px'); el.append(img); const body = Bodies.rectangle(size + Math.random() * (W - 2 * size), -size, size, size, { chamfer: { radius: size * .24 }, restitution: .42, friction: .45, density: .002, angle: Math.random() * 2 - 1 }); Body.setAngularVelocity(body, Math.random() * .16 - .08);
      const t = { el, body }; toys.push(t); Composite.add(world, body); box.append(el); let from = null;
      el.addEventListener('pointerdown', e => { if (e.button) return; const b = box.getBoundingClientRect(), p = { x: e.clientX - b.left, y: e.clientY - b.top }; from = { x: e.clientX, y: e.clientY, far: false }; el.setPointerCapture(e.pointerId); M.Sleeping.set(body, false); held = Constraint.create({ pointA: p, bodyB: body, pointB: { x: p.x - body.position.x, y: p.y - body.position.y }, stiffness: .16, damping: .1, length: 0 }); Composite.add(world, held); el.classList.add('held'); for (const o of toys) M.Sleeping.set(o.body, false); wake() });
      el.addEventListener('pointermove', e => { if (!from || !held) return; const b = box.getBoundingClientRect(); if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 9) from.far = true; held.pointA = { x: Math.max(0, Math.min(W, e.clientX - b.left)), y: Math.max(0, Math.min(H, e.clientY - b.top)) } });
      const drop = () => { if (held) Composite.remove(world, held); held = null; el.classList.remove('held'); const v = body.velocity, s = Math.hypot(v.x, v.y); if (s > 26) Body.setVelocity(body, { x: v.x * 26 / s, y: v.y * 26 / s }) };
      el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop); el.addEventListener('dragstart', e => e.preventDefault());
      el.addEventListener('click', e => { if (from?.far) { e.preventDefault(); e.stopPropagation() } from = null }) };
    if (calm) { for (let i = 0; i < n; i++) { add(i); for (let k = 0; k < 24; k++) Engine.update(engine, 1000 / 60) } for (let k = 0; k < 240; k++) Engine.update(engine, 1000 / 60); draw() }
    else { let i = 0; const next = () => { if (i < n) { add(i++); draw(); wake(); setTimeout(next, 85) } }; setTimeout(next, 380) }
    // scrolling gives the box a little shake
    let y = scrollY, shook = 0; addEventListener('scroll', () => { const d = scrollY - y, now = performance.now(); y = scrollY; if (calm || !seen || held || Math.abs(d) < 14 || now - shook < 260) return; shook = now; for (const t of toys) if (t.body.position.y > H * .4) { M.Sleeping.set(t.body, false); Body.setVelocity(t.body, { x: t.body.velocity.x + Math.random() * 3 - 1.5, y: t.body.velocity.y - Math.min(6, Math.abs(d) * .12) * Math.random() }) } wake() }, { passive: true });
    new IntersectionObserver(e => { seen = e[0].isIntersecting; wake() }).observe(box); document.addEventListener('visibilitychange', wake); addEventListener('pageshow', wake);
    new ResizeObserver(() => { if (box.clientWidth === W && box.clientHeight === H) return; W = box.clientWidth; H = box.clientHeight; fence(); for (const t of toys) { M.Sleeping.set(t.body, false); Body.setPosition(t.body, { x: Math.max(size, Math.min(W - size, t.body.position.x)), y: Math.min(H - size, t.body.position.y) }) } wake() }).observe(box);
  }
}
