/* c8, круг 5: эмиссия стейблов (капитализация USDT + USDC, CoinMetrics) за 7/30/90 дн — множитель семей combo7 (agent4e проверял приток как отдельный сигнал и как запрет продаж на страхе).
   Идея: печать стейблов — свежие деньги (продажи на страхе мельче, покупки крупнее), сжатие — деньги уходят (продажи крупнее, покупки мельче).
   Лог scratchpad/c8/r5_<режим>.txt */
const K = require('./c8_lib.js'), { C } = K;
const mode = process.argv[2] || 'grid';
K.tee('r5_' + mode);
const on = (ctx) => ctx.X.ind.c7_out[ctx.j] > 0.5;
const X_ = (fam, test, m) => (ctx, f, a) => (f === fam && on(ctx) && test(ctx.X.ind, ctx.j) ? (a < 0 ? (m === 0 ? 1e-6 : K.sell(a, m)) : a > 1 ? K.buy(a, m) : a) : a);
const v = (k) => (I, j) => I[k][j];
if (mode === 'grid') {
  for (const [k, t] of [['c8_st30', 5], ['c8_st30', 8], ['c8_st90', 15]]) K.run(`страх ×0,5 при эмиссии ${k.slice(5)} дн > ${t}%`, K.pol(X_('fear', (I, j) => v(k)(I, j) > t, 0.5)));
  for (const [k, t] of [['c8_st30', 0], ['c8_st90', 0], ['c8_st30', -1]]) K.run(`страх ×1,5 при эмиссии ${k.slice(5)} дн < ${t}%`, K.pol(X_('fear', (I, j) => v(k)(I, j) < t, 1.5)));
  for (const t of [0.5, 1, 2]) for (const m of [1.5, 2]) K.run(`покупки ×${m} при эмиссии 7 дн > ${t}%`, K.pol(X_('buy', (I, j) => v('c8_st7')(I, j) > t, m)));
  for (const [k, t] of [['c8_st30', 0], ['c8_st90', 0]]) K.run(`покупки ×0,5 при эмиссии ${k.slice(5)} дн < ${t}%`, K.pol(X_('buy', (I, j) => v(k)(I, j) < t, 0.5)));
  for (const t of [10, 15, 20]) K.run(`вершина ×1,5 при эмиссии 90 дн > ${t}%`, K.pol(X_('top', (I, j) => v('c8_st90')(I, j) > t, 1.5)));
  for (const t of [5, 10]) K.run(`вершина ×0,5 при эмиссии 90 дн < ${t}%`, K.pol(X_('top', (I, j) => v('c8_st90')(I, j) < t, 0.5)));
  for (const t of [3, 5]) K.run(`эйфория ×1,5 при эмиссии 30 дн > ${t}%`, K.pol(X_('euph', (I, j) => v('c8_st30')(I, j) > t, 1.5)));
  for (const t of [0, 1]) K.run(`разворот ×0,5 при эмиссии 30 дн < ${t}%`, K.pol(X_('rev', (I, j) => v('c8_st30')(I, j) < t, 0.5)));
  for (const t of [5, 10]) K.run(`фандинг копить при эмиссии 30 дн > ${t}%`, K.pol(X_('fund', (I, j) => v('c8_st30')(I, j) > t, 0)));
}
