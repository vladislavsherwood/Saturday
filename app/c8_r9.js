/* c8, круг 9: риск-режим самой стратегии — просадка счёта монеты (кэш + монеты на 1 вложенный взнос) от максимума за 365 дн как фильтр продаж/покупок;
   доля резерва в капитале как ограничитель (кэш > 90% → покупки правил крупнее; кэш < 20% → покупки мельче, беречь резерв).
   (Не повторяет: «пол доли монеты» r4 к9, себестоимость позиции wild к4, точность прошлых продаж wild к5, потолок резерва h1 к4, фитили от кэша c7 к8.)
   Состояние счёта на конец вчерашнего дня — через pol.h1 (grow — сброс на новом прогоне, trade — запись кэша и монет после сделок дня; своих сделок нет).
   Лог scratchpad/c8/r9.txt */
const K = require('./c8_lib.js'), { C } = K;
K.tee('r9');
let S = null;
const h1 = { grow: (X, i, s) => { if (!s.on) { s.on = 1; S = { cash: 0, units: 0, n: 0, hist: [] }; } return 1; },
  trade: (ctx) => { const { X, i, cash, units, p } = ctx; S.cash = cash; S.units = units; S.n++; const eq = (cash + units * p) / (S.n * 10); S.hist.push(eq); if (S.hist.length > 365) S.hist.shift(); return 0; } };
const dd = () => { if (!S || !S.hist.length) return 0; const m = Math.max(...S.hist), e = S.hist[S.hist.length - 1]; return (1 - e / m) * 100; };
const csh = (ctx) => { if (!S || S.n < 30) return NaN; const p = ctx.X.c[ctx.i - 1]; const v = S.cash + S.units * p; return v > 0 ? S.cash / v : NaN; };
const SF = ['fear', 'fund', 'qt', 'top', 'pump', 'alt', 'euph'];
const P_ = (ex) => K.pol(ex, {}, { h1 });
const sellIf = (test, m, fams = SF) => (ctx, f, a) => (a < 0 && fams.includes(f) && test(ctx) ? K.sell(a, m) : a);
const buyIf = (test, m) => (ctx, f, a) => (a > 1 && f === 'buy' && test(ctx) ? K.buy(a, m) : a);
K.run('проверка: основа с пустым h1 (должно быть 0)', P_(null));
for (const t of [30, 50, 70]) { K.run(`страх ×1,5 при просадке счёта > ${t}%`, P_(sellIf(() => dd() > t, 1.5, ['fear']))); K.run(`страх ×0,5 при просадке счёта > ${t}%`, P_(sellIf(() => dd() > t, 0.5, ['fear']))); K.run(`покупки ×1,5 при просадке счёта > ${t}%`, P_(buyIf(() => dd() > t, 1.5))); }
for (const t of [10, 20]) K.run(`вершина/эйфория/памп ×1,5 при просадке счёта < ${t}% (счёт у максимума)`, P_(sellIf(() => dd() < t, 1.5, ['top', 'qt', 'euph', 'pump'])));
for (const t of [0.8, 0.9]) for (const m of [1.5, 2]) K.run(`покупки ×${m} при доле резерва > ${t}`, P_(buyIf((ctx) => csh(ctx) > t, m)));
for (const t of [0.1, 0.2]) K.run(`покупки ×0,5 при доле резерва < ${t}`, P_(buyIf((ctx) => csh(ctx) < t, 0.5)));
for (const t of [0.9, 0.95]) K.run(`продажи на страхе ×0,5 при доле резерва > ${t}`, P_(sellIf((ctx) => csh(ctx) > t, 0.5, ['fear'])));
// уточнение: продажи вершины/qt/эйфории/пампа крупнее, когда счёт у своего максимума — не крупным
for (const t of [15, 20, 30]) for (const m of [1.25, 1.5]) K.run(`  не крупные: вершина/qt/эйфория/памп ×${m} при просадке < ${t}%`, P_((ctx, f, a) => (ctx.X.ind.isbig[ctx.j] < 0.5 ? sellIf(() => dd() < t, m, ['top', 'qt', 'euph', 'pump'])(ctx, f, a) : a)));
