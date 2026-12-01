/* c9n, круг 9 (коротко): (а) лестница фиксации прибыли от средней цены покупки — отдельная сделка поверх combo8 (pol.h1.trade): продать долю f позиции, когда цена ≥ k × средняя цена
   (уровни один раз, снова взводятся, когда цена вернётся ниже средней × r); выручка — в резерв монеты, его тратят сигналы дна combo8.
   (б) кэрри квартального базиса Deribit на резерве против векселей США: доля e резерва в «спот + шорт квартального фьючерса» получает текущий годовой базис c8_basis (с 2018-08),
   остальное и всё при базисе ниже векселей + 1 п.п. — векселя; издержки 0,15% на изменение суммы в кэрри. Лог r9.txt */
const N = require('./c9n_lib.js'); N.tee('r9');
const ladder = ({ lv = [2, 3, 5], f = 0.1, r = 1, age = 0 } = {}) => ({ trade(ctx) {
  const { X, j, p, units, s } = ctx; if (s.lastU == null) { s.lastU = 0; s.cost = 0; s.done = lv.map(() => 0); }
  const du = units - s.lastU; if (du > 0) s.cost += du * p; else if (du < 0 && s.lastU > 0) s.cost *= units / s.lastU; s.lastU = units;
  if (!(units > 0) || !(s.cost > 0) || X.ind.age[j] < age) return 0; const avg = s.cost / units;
  if (p < avg * r) s.done = lv.map(() => 0);
  let hit = -1; lv.forEach((k, n) => { if (!s.done[n] && p >= k * avg) hit = n; }); if (hit < 0) return 0;
  for (let n = 0; n <= hit; n++) s.done[n] = 1; s.cost *= 1 - f; s.lastU = units * (1 - f); return -f * units * p; } });
console.log('(а) лестница фиксации прибыли от средней цены (вариантов 12)');
for (const lv of [[2, 3, 5], [1.5, 2, 3], [3, 5, 10]]) for (const f of [0.1, 0.25]) N.run(`лестница ×${lv.join('/')} по ${f * 100}% (взвод ниже средней)`, N.pol(null, {}, { h1: ladder({ lv, f }) }));
for (const f of [0.1, 0.25]) N.run(`лестница ×2/3/5 по ${f * 100}%, взвод ниже средней ×1,5`, N.pol(null, {}, { h1: ladder({ lv: [2, 3, 5], f, r: 1.5 }) }));
for (const f of [0.1, 0.25]) N.run(`лестница ×2/3/5 по ${f * 100}%, монеты старше 365 дн`, N.pol(null, {}, { h1: ladder({ lv: [2, 3, 5], f, age: 365 }) }));
for (const f of [0.1, 0.25]) N.run(`лестница ×1,5/2/3 по ${f * 100}%, взвод ниже средней ×0,8`, N.pol(null, {}, { h1: ladder({ lv: [1.5, 2, 3], f, r: 0.8 }) }));
// (б) кэрри
const TB = { 2014: 0.03, 2015: 0.05, 2016: 0.32, 2017: 0.93, 2018: 1.94, 2019: 2.06, 2020: 0.36, 2021: 0.05, 2022: 2.02, 2023: 5.07, 2024: 4.97, 2025: 4.2, 2026: 3.9 };
const yr = (t) => new Date(t * 864e5).getUTCFullYear(), tb = (X, i) => (TB[yr(X.ind.t[i])] || 0) / 100 / 365;
const yTB = { grow: (X, i) => 1 + tb(X, i) };
const carry = (e = 0.9, cost = 0.0015, prem = 1) => ({
  grow(X, i, s) { const j = i - 1; const b = X.ind.c8_basis ? X.ind.c8_basis[j] : NaN; const on = isFinite(b) && b > (TB[yr(X.ind.t[i])] || 0) + prem; s.on = on; return 1 + (on ? e * Math.max(-50, b) / 100 / 365 + (1 - e) * tb(X, i) : tb(X, i)); },
  end(ctx) { const { cash, s } = ctx; const tgt = s.on ? 0.9 * cash : 0; const ch = Math.abs(tgt - (s.prev || 0)); s.prev = tgt; return ch * cost; } });
console.log('(б) кэрри квартального базиса Deribit против векселей (оба — доход на резерв; основа стенда без дохода)');
const P = N.P; const { C } = N;
const rTB = N.run('векселя на весь резерв (как h1 к1)', N.pol(null, {}, { h1: yTB }));
for (const [e, cost, prem] of [[0.9, 0.0015, 1], [0.5, 0.0015, 1], [0.9, 0.003, 1], [0.9, 0.0015, 3]]) N.run(`кэрри базиса e ${e}, издержки ${cost * 100}%, порог векселя + ${prem} п.п.`, N.pol(null, {}, { h1: carry(e, cost, prem) }));
// базис по годам
const B = C.BY.BTC; const by = {}; for (let j = 0; j < B.n; j++) { const v = B.ind.c8_basis[j]; if (!isFinite(v)) continue; const y = yr(B.ind.t[j]); (by[y] = by[y] || []).push(v); }
console.log('годовой базис квартального фьючерса Deribit, средний по годам: ' + Object.keys(by).map((y) => `${y} ${(by[y].reduce((a, b) => a + b, 0) / by[y].length).toFixed(1)}% (вексели ${TB[y]}%)`).join(', '));
// проверка: без издержек и без порога
N.run('кэрри базиса e 0,9, без издержек, порог векселя + 1', N.pol(null, {}, { h1: carry(0.9, 0, 1) }));
N.run('кэрри базиса e 0,9, без издержек, порог векселя + 0', N.pol(null, {}, { h1: carry(0.9, 0, 0) }));
// кэрри с полосой: хедж (сумма в кэрри H) перестраивается к e × резерв, только если отклонение > band; доход — базис на min(H, резерв), остальное — векселя
const carryB = (e = 0.9, cost = 0.0015, prem = 1, band = 0.2) => ({
  grow(X, i, s) { const j = i - 1; const b = X.ind.c8_basis ? X.ind.c8_basis[j] : NaN; s.on = isFinite(b) && b > (TB[yr(X.ind.t[i])] || 0) + prem; s.b = b; s.tb = tb(X, i); return 1; },
  end(ctx) { const { cash, s } = ctx; const tgt = s.on ? e * cash : 0; s.H = s.H || 0; let c = 0;
    if (Math.abs(tgt - s.H) > band * Math.max(tgt, s.H) || (!s.on && s.H > 0)) { c = Math.abs(tgt - s.H) * cost; s.H = tgt; }
    const h = Math.min(s.H, cash); const inc = (s.on || h > 0 ? h * Math.max(-50, s.b || 0) / 100 / 365 : 0) + (cash - h) * s.tb; return c - inc; } });
for (const band of [0.1, 0.25, 0.5]) N.run(`кэрри базиса e 0,9, издержки 0,15%, полоса ${band * 100}%`, N.pol(null, {}, { h1: carryB(0.9, 0.0015, 1, band) }));
N.run('кэрри базиса, полоса 25%, издержки 0,3%', N.pol(null, {}, { h1: carryB(0.9, 0.003, 1, 0.25) }));
N.run('кэрри базиса, полоса 25%, только с 2024 (раньше — векселя)', N.pol(null, {}, { h1: { ...carryB(0.9, 0.0015, 1, 0.25), grow(X, i, s) { const j = i - 1; const b = X.ind.c8_basis[j]; s.on = X.ind.t[i] >= N.T('2024-01-01') && isFinite(b) && b > (TB[yr(X.ind.t[i])] || 0) + 1; s.b = b; s.tb = tb(X, i); return 1; } } }));
