// Website edition: takes out every pretend ad and pretend price. Coins, upgrades and rewards you earn by playing all stay.
window.WC_WEB = 1;
(() => {
  const BAD = /\$\s?\d|\bwatch\b.*\bads?\b|\bads?\b|\bpurchases?\b|restore|billing|test version|no money|real money/i, OK = /adventure/i;
  const off = e => { if (!e.dataset.wcOff) { e.dataset.wcOff = 1; e.style.setProperty('display', 'none', 'important') } };
  const sweep = () => {
    const app = document.getElementById('app') || document.body; if (!app) return;
    // small pieces first, then a card only if what is still showing on it mentions an ad or a price
    const left = e => { let t = ''; for (const c of e.childNodes) t += c.nodeType === 3 ? c.data + ' ' : c.dataset && !c.dataset.wcOff ? left(c) + ' ' : ''; return t };
    for (const e of app.querySelectorAll('button,.strip,p')) if (!e.dataset.wcOff) { const t = left(e); if (t.length < 400 && BAD.test(t) && !OK.test(t)) off(e) }
    for (const e of app.querySelectorAll('.card,.feat')) if (!e.dataset.wcOff && !e.querySelector('.card')) { const t = left(e); if (t.length < 700 && BAD.test(t) && !OK.test(t)) off(e) }
    // a heading, shelf or jump chip with nothing left under it goes too
    for (const g of app.querySelectorAll('.grid,.packs,.two,.row,.g2,.g3')) if (g.children.length && [...g.children].every(c => c.dataset.wcOff)) off(g);
    for (const h of app.querySelectorAll('h2.sect,h3.sect')) { let n = h.nextElementSibling, any = false; while (n && !n.matches('.sect')) { if (!n.dataset.wcOff && n.tagName !== 'SPAN' && n.textContent.trim()) any = true; n = n.nextElementSibling } if (!any) off(h) }
  };
  const go = () => { sweep(); new MutationObserver(sweep).observe(document.body, { childList: true, subtree: true, characterData: true }) };
  document.body ? go() : document.addEventListener('DOMContentLoaded', go);
})();
