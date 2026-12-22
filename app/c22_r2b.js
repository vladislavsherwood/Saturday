/* c22 круг 2б: полные строки халвинг-вариантов (разведка): H1 «0–365 дн после халвинга: страх ×0,5», H2 «365–640: продажи ×1,5», H1+H2, соседи H1 (×0,25 / ×0,75; окно 0–300 / 0–450). */
const B = require('./c22_lib.js'); B.tee('r2b');
const I = require('./c22_ind.js');
const { F75p } = B; const A0 = F75p.c7_act;
const sellM = (a, m) => Math.max(-1, a * m);
const V = (g) => ({ ...F75p, c7_act: (ctx) => g(ctx, A0(ctx), ctx.r.f) });
const ph = (ctx) => I.get(ctx.X, 'halv')[ctx.j];
const TOPF = new Set(['qt', 'top', 'pump', 'alt', 'euph']);
const H1 = (m = 0.5, w = 365) => (c, a, f) => (f === 'fear' && ph(c) < w ? sellM(a, m) : a);
const H2 = (c, a, f) => ((f === 'fear' || TOPF.has(f)) && ph(c) >= 365 && ph(c) < 640 ? sellM(a, 1.5) : a);
B.scr('H1 страх ×0,5 (0–365)', V(H1()), { w: 30 });
B.scr('H2 продажи ×1,5 (365–640)', V(H2), { w: 30 });
B.scr('H1+H2', V((c, a, f) => H2(c, H1()(c, a, f), f)), { w: 30 });
for (const [m, w] of [[0.25, 365], [0.75, 365], [0.5, 300], [0.5, 450]]) B.scr(`H1 ×${m} 0–${w}`, V(H1(m, w)), { w: 30 });
console.log(B.mineTxt(B.mine(V(H1()))));
