/* c20 круг 9: где работает Q / Q0 — «без эпизода» (правка выключена в окне) и портфель по годам старта. node c20_r9.js Q | Q0 */
const B = require('./c20_lib.js'); const part = process.argv[2] || 'Q'; B.tee('r9_' + part);
const { bm, scr, sg } = B;
const O = part === 'Q' ? { x: 0.2, kU: 3, kR: 1.5 } : { x: 0.2, kU: 3 };
const full = scr(part + ' (всё)', bm(O), { w: 22 });
const ds = (t) => new Date(t * 864e5).toISOString().slice(0, 10);
const by = {}; full.p.x.full.forEach(([t], k) => { const y = ds(t).slice(0, 4); (by[y] = by[y] || []).push(full.p.d[k]); });
console.log('портфель Δ по году старта (среднее, лучше/хуже): ' + Object.entries(by).map(([y, a]) => `${y} ${sg(a.reduce((s, v) => s + v, 0) / a.length)} ${a.filter((v) => v > 1e-9).length}/${a.filter((v) => v < -1e-9).length}`).join(' | '));
const W = { '2018–19': ['2018-01-01', '2019-12-31'], '2020-03': ['2020-02-20', '2020-06-30'], '2022': ['2021-12-01', '2023-03-31'], '2026': ['2025-11-01', '2026-12-31'] };
for (const [k, w] of Object.entries(W)) scr(`${part} без ${k}`, bm({ ...O, win: w }), { w: 22 });
console.log('вариантов:', Object.keys(W).length + 1);
