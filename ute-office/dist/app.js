// Calculators, the quote on the home page, and what's saved on this device.
const Store = { k: 'ute_v1', get() { let d = null; try { d = JSON.parse(localStorage.getItem(this.k)) } catch { } return { me: {}, past: [], ...(d && typeof d === 'object' ? d : {}) } }, set(d) { try { localStorage.setItem(this.k, JSON.stringify(d)); return true } catch { return false } } };
const today = (add = 0) => { const d = new Date(); d.setDate(d.getDate() + add); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` };
const blank = kind => ({ kind, no: '', date: today(), due: today(kind === 'invoice' ? 14 : 30), to: '', items: [{ d: '', q: 1, p: '' }], inc: false, note: '' });
const addToQuote = lines => { const s = Store.get(), q = s.quote || blank('quote'); q.items = [...q.items.filter(i => i.d || i.p), ...lines.map(([d, n, p]) => ({ d, q: n, p: p ?? '' }))]; s.quote = q; return Store.set(s) };
{
  const $ = (q, e = document) => e.querySelector(q), T = document.body.dataset.tool, root = document.body.dataset.root, end = document.body.dataset.end;
  if (T && Sums.TOOLS[T]) {
    const t = Sums.TOOLS[T], v = Sums.start(T), form = $('form.f'), key = 'ute_' + T;
    try { Object.assign(v, Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(key)) || {}).filter(([k, x]) => k in v && typeof x === typeof v[k]))) } catch { }
    const el = k => form.elements[k]; for (const [k, , , , o] of t.f) el(k).value = v[k];
    const draw = () => { for (const [k, , , , o, when] of t.f) $(`[data-f=${k}]`).hidden = !!when && !when(v); const s = t.sum(v), ok = !/NaN|∞/.test(JSON.stringify(s));
      $('.ans').textContent = ok ? s.big[0] : 'Not yet'; $('.ans+p').textContent = ok ? s.big[1] : 'Fill in the numbers and the answer turns up here.';
      $('.rows').replaceChildren(...(ok ? s.rows : []).map(([a, b]) => { const d = document.createElement('div'), x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; d.append(x, y); return d })); const b = $('.add'); if (b) b.disabled = !ok; return ok && s };
    form.addEventListener('input', e => { const k = e.target.name; if (!(k in v)) return; v[k] = typeof v[k] === 'number' ? Math.max(0, parseFloat(e.target.value) || 0) : e.target.value; if (T === 'gravel' && k === 'mat') { v.kg = Sums.WEIGHT[v.mat]; el('kg').value = v.kg } draw(); try { localStorage.setItem(key, JSON.stringify(v)) } catch { } });
    form.addEventListener('submit', e => e.preventDefault());
    $('.add')?.addEventListener('click', () => { const s = draw(); if (!s) return; const ok = addToQuote(s.order), p = $('.said'); p.textContent = ok ? 'Added. ' : "Couldn't save it. Your browser may be blocking storage. "; if (ok) { const a = document.createElement('a'); a.href = `${root}quote/${end}`; a.textContent = 'Open your quote'; p.append(a) } });
    draw();
  }
  const book = $('[data-quick]');
  if (book) { const job = [['Labour, hour', 6, 95, 'hr'], ['Decking boards, lineal metre', 40, 8.5, 'm'], ['Tip run', 1, 120, '']], outs = book.querySelectorAll('.job output'), nums = book.querySelectorAll('.step span'), d = { reg: true };
    const draw = () => { d.items = job.map(j => ({ q: j[1], p: j[2] })); const t = Sums.totals(d); t.lines.forEach((x, i) => { outs[i].textContent = Sums.money(x); nums[i].textContent = `${job[i][1]} ${job[i][3]}` }); $('.gst', book).textContent = Sums.money(t.gst); $('.sum .t:last-child', book).textContent = Sums.money(t.total) };
    book.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { const j = job[b.dataset.i]; j[1] = Math.max(0, j[1] + +b.dataset.by); draw() } if (e.target.closest('.btn')) addToQuote(job.filter(j => j[1]).map(j => [j[0], j[1], j[2]])) }); draw() }
  document.querySelectorAll('ins.adsbygoogle').forEach(() => { try { (window.adsbygoogle = window.adsbygoogle || []).push({}) } catch { } });
  if ('serviceWorker' in navigator && document.body.dataset.off) addEventListener('load', () => navigator.serviceWorker.register(root + 'sw.js').catch(() => { }));
}
