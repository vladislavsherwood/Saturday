/* c8, круг 2: Puell multiple (выпуск BTC в $ к его годовой средней) — множитель семей combo7. Низкий Puell — майнеры продают дёшево (капитуляция/год после халвинга),
   диагностика круга 1: продажи на страхе при Puell < 0,79 — монета через 90 дн +0,12 (против −0,21/−0,12), покупки при Puell < 0,6 — +0,26 (против −0,21 при > 0,91), обе половины.
   Лог scratchpad/c8/r2.txt; режим: grid | plat | eps */
const K = require('./c8_lib.js'), { C } = K;
const mode = process.argv[2] || 'grid';
K.tee('r2_' + mode);
const pu = (I, j) => I.c8_puell[j];
const fearX = (t, m, age = 0) => (ctx, f, a) => (f === 'fear' && a < 0 && pu(ctx.X.ind, ctx.j) < t && ctx.X.ind.age[ctx.j] > age && ctx.X.ind.c7_out[ctx.j] > 0.5 ? (m === 'k' ? 1e-6 : m === 'v' ? 1 : K.sell(a, m)) : a);
const buyX = (t, m, hi = false) => (ctx, f, a) => (f === 'buy' && a > 1 && (hi ? pu(ctx.X.ind, ctx.j) > t : pu(ctx.X.ind, ctx.j) < t) && ctx.X.ind.c7_out[ctx.j] > 0.5 ? K.buy(a, m) : a);
const both = (...fs) => (ctx, f, a) => fs.reduce((x, g) => g(ctx, f, x), a);
if (mode === 'grid') {
  for (const t of [0.6, 0.7, 0.8, 0.9]) for (const m of [0.5, 'k', 'v']) K.run(`страх ${m === 'k' ? 'копить' : m === 'v' ? 'взнос' : '×' + m} при Puell < ${t}`, K.pol(fearX(t, m)));
  for (const t of [0.6, 0.7, 0.8, 0.9]) for (const m of [1.5, 2]) K.run(`покупки ×${m} при Puell < ${t}`, K.pol(buyX(t, m)));
  for (const t of [1.0, 1.2, 1.5]) K.run(`покупки ×0,5 при Puell > ${t}`, K.pol(buyX(t, 0.5, true)));
}
if (mode === 'g2') { // уточнение по итогам grid
  for (const t of [0.5, 0.55, 0.6, 0.65, 0.7]) for (const m of [1.25, 1.5, 2, 3]) K.run(`покупки ×${m} при Puell < ${t}`, K.pol(buyX(t, m)));
  for (const t of [0.6, 0.7, 0.8]) for (const m of [0.75, 0.5]) K.run(`страх ×${m} при Puell < ${t}, возраст > 365`, K.pol(fearX(t, m, 365)));
}
if (mode === 'eps') {
  const [t, m] = (process.argv[3] || '0.6,2').split(',').map(Number);
  for (const [nm, [a, b]] of Object.entries(K.EPS)) { C.setWindow(a, b); K.run(`покупки ×${m} при Puell < ${t}, без ${nm}`, K.pol(buyX(t, m))); }
  C.setWindow('1900-01-01', '1900-01-02');
}
