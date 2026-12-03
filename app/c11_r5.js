/* c11 круг 5: плато «ловушка в три фазы» по размеру и вариант «фаза 0 как combo8 + доп. фазы 1/2». */
const B = require('./c11_lib.js'); B.tee('r5');
const { pv, scl, scr } = B; const W0 = B.W0;
const st = (m, ph = [0, 1, 2], w = null) => { const ws = w || ph.map(() => m / ph.length); return pv({ wick: { lv: scl(ws[0]), phase: ph[0] }, wickX: ph.slice(1).map((p, k) => ({ ...W0, lv: scl(ws[k + 1]), phase: p })) }); };
const xmr = (p) => { const X = B.C.BY.XMR; return ['h1', 'h2', 'full'].map((h) => B.EW(X, p, B.C.mini, h).toFixed(1)).join('/'); };
const V = [];
for (const m of [2.25, 2.5, 3]) V.push([`3ф ×${m}`, st(m)]);
V.push(['ф0×1 + ф1,ф2×0,5', st(0, [0, 1, 2], [1, 0.5, 0.5])]);
V.push(['ф0×1 + ф1,ф2×0,25', st(0, [0, 1, 2], [1, 0.25, 0.25])]);
V.push(['ф0×1 + ф1,ф2×0,75', st(0, [0, 1, 2], [1, 0.75, 0.75])]);
V.push(['ф0×1,5 + ф1,ф2×0,25', st(0, [0, 1, 2], [1.5, 0.25, 0.25])]);
for (const [nm, p] of V) { const r = scr(nm, p, { w: 22 }); console.log('   XMR h1/h2/full ' + xmr(p)); }
