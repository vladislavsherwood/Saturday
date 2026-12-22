/* c22 круг 4: «первая паника нового медведя» — покупки семьи buy × m, если максимум BTC был ≤ W дней назад и BTC ниже максимума > 15%; только подбор. */
const B = require('./c22_lib.js'); B.tee('r4');
const I = require('./c22_ind.js');
const { F75p } = B; const A0 = F75p.c7_act;
const buyM = (a, m) => 1 + (a - 1) * m;
const V = (g) => ({ ...F75p, c7_act: (ctx) => g(ctx, A0(ctx), ctx.r.f) });
let n = 0;
for (const W of [60, 90, 120]) for (const m of [0.25, 0.5]) for (const only of ['all', 'pan']) {
  const g = (c, a, f) => { if (f !== 'buy' || !(a > 1)) return a; if (only === 'pan' && !c.r.conds.some((x) => x.ind === 'usdt')) return a; const d = I.get(c.X, 'bathd')[c.j]; return d <= W && c.X.ind.btcath[c.j] > 15 ? buyM(a, m) : a; };
  B.tuneOnly(`свежий медведь W${W} ×${m} ${only}`, V(g)); n++;
}
console.log('вариантов', n);
