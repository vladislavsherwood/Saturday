/* c8, круг 4: резервы бирж и потоки на биржи (CoinMetrics: BTC SplyExNtv, Flow In/Out; ETH SplyExNtv) — множитель семей combo7.
   Идея: рост резервов бирж = монеты несут продавать (давление), отток = копят. Диагностика круга 1 слабая (разница терцилей 0,08–0,14 у страха, 0,25–0,56 у покупок/разворота, знак не везде в обеих половинах).
   Лог scratchpad/c8/r4_<режим>.txt */
const K = require('./c8_lib.js'), { C } = K;
const mode = process.argv[2] || 'grid';
K.tee('r4_' + mode);
const on = (ctx) => ctx.X.ind.c7_out[ctx.j] > 0.5;
const X_ = (fam, test, m) => (ctx, f, a) => (f === fam && on(ctx) && test(ctx.X.ind, ctx.j) ? (a < 0 ? (m === 0 ? 1e-6 : K.sell(a, m)) : a > 1 ? K.buy(a, m) : a) : a);
const v = (k) => (I, j) => I[k][j];
if (mode === 'grid') {
  for (const t of [1, 2]) for (const m of [0.5, 1.5]) K.run(`страх ×${m} при резервах BTC за 30 дн > +${t}%`, K.pol(X_('fear', (I, j) => v('c8_exr30')(I, j) > t, m)));
  for (const t of [-1, -2]) for (const m of [0.5, 1.5]) K.run(`страх ×${m} при резервах BTC за 30 дн < ${t}%`, K.pol(X_('fear', (I, j) => v('c8_exr30')(I, j) < t, m)));
  for (const t of [3, 5]) K.run(`страх ×1,5 при резервах BTC за 90 дн > +${t}%`, K.pol(X_('fear', (I, j) => v('c8_exr90')(I, j) > t, 1.5)));
  for (const t of [0.5, 1]) for (const m of [1.5, 0.5]) K.run(`страх ×${m} при притоке BTC на биржи за 7 дн > ${t}% резервов`, K.pol(X_('fear', (I, j) => v('c8_nf7')(I, j) > t, m)));
  for (const t of [1, 2]) K.run(`покупки ×1,5 при резервах ETH за 30 дн > +${t}%`, K.pol(X_('buy', (I, j) => v('c8_eexr30')(I, j) > t, 1.5)));
  for (const t of [-2, -4]) K.run(`покупки ×1,5 при резервах BTC за 90 дн < ${t}%`, K.pol(X_('buy', (I, j) => v('c8_exr90')(I, j) < t, 1.5)));
  for (const t of [2, 4]) K.run(`покупки ×1,5 при резервах BTC за 90 дн > +${t}%`, K.pol(X_('buy', (I, j) => v('c8_exr90')(I, j) > t, 1.5)));
  for (const t of [0, 1]) for (const m of [0.5, 0]) K.run(`фандинг ×${m || 'копить'} при резервах BTC за 30 дн > ${t}%`, K.pol(X_('fund', (I, j) => v('c8_exr30')(I, j) > t, m)));
  for (const t of [0.3, 0.5]) K.run(`разворот ×0,5 при притоке за 7 дн < −${t}%`, K.pol(X_('rev', (I, j) => v('c8_nf7')(I, j) < -t, 0.5)));
  for (const t of [-1, -2]) K.run(`вершина ×0,5 при резервах BTC за 30 дн < ${t}%`, K.pol(X_('top', (I, j) => v('c8_exr30')(I, j) < t, 0.5)));
  for (const t of [-1, -2]) K.run(`вершина ×1,5 при резервах BTC за 30 дн > ${t}%`, K.pol(X_('top', (I, j) => v('c8_exr30')(I, j) > t, 1.5)));
  for (const t of [1, 2]) K.run(`qt ×1,5 при резервах BTC за 30 дн > ${t}%`, K.pol(X_('qt', (I, j) => v('c8_exr30')(I, j) > t, 1.5)));
}
if (mode === 'plat') {
  for (const t of [0.5, 1, 1.5, 2, 3]) for (const m of [0.25, 0.5, 0]) K.run(`фандинг ×${m || 'копить'} при резервах BTC за 30 дн > ${t}%`, K.pol(X_('fund', (I, j) => v('c8_exr30')(I, j) > t, m)));
  for (const t of [3, 4, 5, 6, 7]) for (const m of [1.25, 1.5, 2]) K.run(`страх ×${m} при резервах BTC за 90 дн > +${t}%`, K.pol(X_('fear', (I, j) => v('c8_exr90')(I, j) > t, m)));
  for (const t of [4, 5, 6]) K.run(`страх ×1,5 при резервах за 90 дн > +${t}%, не крупные`, K.pol(X_('fear', (I, j) => v('c8_exr90')(I, j) > t && I.isbig[j] < 0.5, 1.5)));
}
if (mode === 'eps') {
  const F1 = X_('fund', (I, j) => v('c8_exr30')(I, j) > 2, 0), F2 = X_('fear', (I, j) => v('c8_exr90')(I, j) > 5 && I.isbig[j] < 0.5, 1.5);
  for (const [nm, F] of [['фандинг копить при резервах 30д > 2%', F1], ['страх ×1,5 при резервах 90д > 5%, не крупные', F2]]) {
    K.run(nm, K.pol(F));
    for (const [e, [a, b]] of Object.entries(K.EPS)) { C.setWindow(a, b); K.run(`  без ${e}`, K.pol(F)); }
    C.setWindow('1900-01-01', '1900-01-02');
    for (let y = 2017; y <= 2026; y++) { const a = K.T(y + '-01-01'), b = K.T(y + '-12-31'); const G = (ctx, f, x) => (ctx.X.ind.t[ctx.j] >= a && ctx.X.ind.t[ctx.j] <= b ? F(ctx, f, x) : x); K.run(`  только ${y}`, K.pol(G)); }
  }
  // месяцы условий
  for (const [k, t] of [['c8_exr30', 2], ['c8_exr90', 5]]) { const cnt = {}; for (let tt = K.T('2017-01-01'); tt <= K.T('2026-11-30'); tt++) if (K.at(K.M[k], tt) > t) { const d = K.L.day(tt).slice(0, 7); cnt[d] = (cnt[d] || 0) + 1; } console.log(`${k} > ${t}:`, Object.entries(cnt).map(([a, b]) => `${a}:${b}`).join(' ')); }
}
