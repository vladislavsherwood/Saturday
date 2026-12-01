/* c8, круг 6: внутрирыночное — ширина нашей выборки по SMA50 / SMA200 (доля монет выше средней), дисперсия 30-дн. доходностей альтов (к её году) — множитель семей combo7.
   (Ширина по SMA200 как отдельный сигнал вершины/возврата и стадность как запрет продаж — уже отвергнуты: h3 к3, agent3 к5, wild к2.)
   Диагностика круга 1: страх при ширине50 > 0,25 — монета через 90 дн −0,20 (продажа верна) против −0,10 при < 0,11; страх при дисперсии к году > 1,03 — −0,19 против −0,08;
   покупки при дисперсии к году > 1,07 — +0,21 против −0,17; знак в обеих половинах. Лог scratchpad/c8/r6_<режим>.txt */
const K = require('./c8_lib.js'), { C } = K;
const mode = process.argv[2] || 'grid';
K.tee('r6_' + mode);
const on = (ctx) => ctx.X.ind.c7_out[ctx.j] > 0.5;
const X_ = (fam, test, m) => (ctx, f, a) => (f === fam && on(ctx) && test(ctx.X.ind, ctx.j) ? (a < 0 ? (m === 0 ? 1e-6 : K.sell(a, m)) : a > 1 ? K.buy(a, m) : a) : a);
const v = (k) => (I, j) => I[k][j];
if (mode === 'grid') {
  for (const t of [0.3, 0.4, 0.5]) K.run(`страх ×1,5 при ширине50 > ${t}`, K.pol(X_('fear', (I, j) => v('c8_br50')(I, j) > t, 1.5)));
  for (const t of [0.05, 0.1]) K.run(`страх ×0,5 при ширине50 < ${t}`, K.pol(X_('fear', (I, j) => v('c8_br50')(I, j) < t, 0.5)));
  for (const t of [1.2, 1.4]) K.run(`страх ×1,5 при дисперсии к году > ${t}`, K.pol(X_('fear', (I, j) => v('c8_dispr')(I, j) > t, 1.5)));
  for (const t of [0.8, 0.7]) K.run(`страх ×0,5 при дисперсии к году < ${t}`, K.pol(X_('fear', (I, j) => v('c8_dispr')(I, j) < t, 0.5)));
  for (const t of [1.1, 1.3, 1.5]) K.run(`покупки ×1,5 при дисперсии к году > ${t}`, K.pol(X_('buy', (I, j) => v('c8_dispr')(I, j) > t, 1.5)));
  for (const t of [0.8, 0.9]) K.run(`покупки ×0,5 при дисперсии к году < ${t}`, K.pol(X_('buy', (I, j) => v('c8_dispr')(I, j) < t, 0.5)));
  for (const t of [0.03, 0.05, 0.1]) K.run(`покупки ×1,5 при ширине50 < ${t}`, K.pol(X_('buy', (I, j) => v('c8_br50')(I, j) < t, 1.5)));
  for (const t of [0.8, 0.9]) K.run(`вершина ×1,5 при ширине200 > ${t}`, K.pol(X_('top', (I, j) => v('c8_br200')(I, j) > t, 1.5)));
  for (const t of [0.6, 0.7]) K.run(`вершина ×0,5 при ширине200 < ${t}`, K.pol(X_('top', (I, j) => v('c8_br200')(I, j) < t, 0.5)));
  for (const t of [0.3, 0.5]) K.run(`qt ×0,5 при ширине50 < ${t}`, K.pol(X_('qt', (I, j) => v('c8_br50')(I, j) < t, 0.5)));
  for (const t of [0.6, 0.7]) K.run(`разворот ×0,5 при ширине50 < ${t}`, K.pol(X_('rev', (I, j) => v('c8_br50')(I, j) < t, 0.5)));
  for (const t of [0.8, 0.9]) K.run(`эйфория ×1,5 при ширине50 > ${t}`, K.pol(X_('euph', (I, j) => v('c8_br50')(I, j) > t, 1.5)));
}
if (mode === 'g2') { // страх крупнее при высокой дисперсии альтов: формы под строгую
  const nb = (I, j) => I.isbig[j] < 0.5, nm = (I, j) => I.meme[j] < 0.5, al = (I, j) => nb(I, j) && nm(I, j), old = (I, j) => I.age[j] > 365;
  for (const t of [1.1, 1.2, 1.3]) for (const m of [1.25, 1.5]) {
    K.run(`страх ×${m} при дисперсии > ${t}`, K.pol(X_('fear', (I, j) => v('c8_dispr')(I, j) > t, m)));
    K.run(`  не крупные`, K.pol(X_('fear', (I, j) => v('c8_dispr')(I, j) > t && nb(I, j), m)));
    K.run(`  альты`, K.pol(X_('fear', (I, j) => v('c8_dispr')(I, j) > t && al(I, j), m)));
    K.run(`  возраст > 365`, K.pol(X_('fear', (I, j) => v('c8_dispr')(I, j) > t && old(I, j), m)));
  }
}
if (mode === 'g3') { // то же с возрастом монеты > 540 / 730 (HYPE — худшая монета отбора во всех формах g2)
  for (const ag of [540, 730]) for (const t of [1.1, 1.2, 1.3]) for (const m of [1.25, 1.5]) K.run(`страх ×${m} при дисперсии > ${t}, возраст > ${ag}`, K.pol(X_('fear', (I, j) => v('c8_dispr')(I, j) > t && I.age[j] > ag, m)));
}
