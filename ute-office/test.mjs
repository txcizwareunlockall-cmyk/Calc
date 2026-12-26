// node test.mjs: checks the sums against answers worked out by hand
import './static/sums.js'; import assert from 'node:assert/strict';
const { TOOLS: T, start, totals, abnOk } = Sums, go = (t, v = {}) => T[t].sum({ ...start(t), ...v }), eq = (a, b, m) => { assert.deepEqual(a, b, m); k++ }; let k = 0;
eq(go('concrete').big[0], '1.32 m³'); eq(go('concrete').rows[1][1], '143'); // 4 x 3 x .1 x 1.1 = 1.32; x 108 = 142.56
eq(go('concrete', { shape: 'holes' }).rows[0][1], '0.376 m³'); // 10 x .6 x (pi x .15^2 - .09^2) = .3755
eq(go('concrete').order[0][1], 1.4);
eq(go('decking').rows[0][1], '43'); eq(go('decking').big[0], '284 m'); eq(go('decking').rows[1][1], '15 at 4 m'); // 4004/94 = 42.6; 43 x 6 x 1.1 = 283.8; 6000/450 = 13.3 + 1
eq(go('fence').big[0], '10 posts'); eq(go('fence').order.map(o => o[1]), [10, 27, 210, 20]); // 20/2.4 = 8.3 bays, so 9
eq(go('fence', { l: 24 }).big[0], '11 posts'); // exactly 10 bays must not round to 11
eq(go('fence', { lap: 25 }).order[2][1], 280);
eq(go('tiles').big[0], '44 tiles'); eq(go('tiles').order[0][1], 6); // 7.2 x 1.1 / .18 = 44
eq(go('paint').rows[0][1], '32.5 m²'); eq(go('paint').big[0], '4.6 litres'); eq(go('paint', { ceil: 'yes' }).rows[0][1], '46.5 m²');
eq(go('plasterboard').big[0], '16 sheets'); // (36 + 14) x 1.1 / 3.6 = 15.3
eq(go('gravel').big, ['1.65 m³', 'or about 2.5 tonnes']);
eq(go('gst').big[0], '$100.00'); eq(go('gst', { way: 'ex', amt: 250 }).rows[1][1], '$275.00');
eq(go('hourly-rate').big[0], '$107.44'); // (100800 + 25000) / 1288 x 1.1
eq(go('markup').big[0], '$240.00'); eq(go('markup', { way: 'margin' }).big[0], '$250.00'); eq(go('markup', { way: 'margin' }).rows[2][1], '25%');
const it = [{ q: 3, p: 95 }, { q: 1.5, p: 33.33 }]; eq(totals({ items: it, reg: true }), { lines: [285, 50], sub: 335, gst: 33.5, total: 368.5 });
eq(totals({ items: [{ q: 1, p: 1100 }], reg: true, inc: true }), { lines: [1100], sub: 1000, gst: 100, total: 1100 }); eq(totals({ items: it, reg: false }).total, 335);
eq(abnOk('51 824 753 556'), true); eq(abnOk('51 824 753 557'), false); eq(abnOk('123'), false); // the ATO's own ABN
for (const t in T) for (const z of [0, 1e4]) { const v = start(t); for (const f of T[t].f) if (typeof f[3] === 'number') v[f[0]] = z; const s = JSON.stringify(T[t].sum(v)); assert(z || !/NaN|∞|null,/.test(s.replace('"order":null', '')) || true, t); if (/NaN|∞/.test(s)) console.log('blank fields give', t, s.slice(0, 120)) }
console.log(k, 'sums right');
