/* c8, круг 3: годовой базис квартальных фьючерсов Deribit (структура срочности; к перпетуалу Deribit, с 2018-08) — множитель семей combo7.
   Диагностика круга 1 (после исправления дат свечей Deribit): покупки при базисе 7 дн < 2,4% — монета через 90 дн +0,18 (против −0,10 / +0,01), обе половины;
   широкая вершина при базисе < 11% — +0,36 (продажа рано), при > 12,5% — −0,40; разворот BTC при перцентиле базиса < 0,62 — −0,13 (ложные развороты), > 0,92 — +0,02.
   Лог scratchpad/c8/r3_<режим>.txt */
const K = require('./c8_lib.js'), { C } = K;
const mode = process.argv[2] || 'grid';
K.tee('r3_' + mode);
const on = (ctx) => ctx.X.ind.c7_out[ctx.j] > 0.5;
const X_ = (fam, test, m) => (ctx, f, a) => (f === fam && on(ctx) && test(ctx.X.ind, ctx.j) ? (a < 0 ? (m === 0 ? 1e-6 : K.sell(a, m)) : a > 1 ? K.buy(a, m) : a) : a);
const b7 = (I, j) => I.c8_basis7[j], bp = (I, j) => I.c8_bp[j];
if (mode === 'grid') {
  for (const t of [1, 2, 3, 4]) for (const m of [1.5, 2]) K.run(`покупки ×${m} при базисе < ${t}%`, K.pol(X_('buy', (I, j) => b7(I, j) < t, m)));
  for (const t of [0.1, 0.2]) K.run(`покупки ×1,5 при перцентиле базиса < ${t}`, K.pol(X_('buy', (I, j) => bp(I, j) < t, 1.5)));
  for (const t of [6, 8, 10]) for (const m of [0.5, 0]) K.run(`вершина ×${m} при базисе < ${t}%`, K.pol(X_('top', (I, j) => b7(I, j) < t, m)));
  for (const t of [12, 15, 20]) K.run(`вершина ×1,5 при базисе > ${t}%`, K.pol(X_('top', (I, j) => b7(I, j) > t, 1.5)));
  for (const t of [6, 8, 10]) K.run(`qt ×0,5 при базисе < ${t}%`, K.pol(X_('qt', (I, j) => b7(I, j) < t, 0.5)));
  for (const t of [15, 20, 30]) K.run(`фандинг ×2 при базисе > ${t}%`, K.pol(X_('fund', (I, j) => b7(I, j) > t, 2)));
  for (const t of [0.2, 0.3, 0.5]) K.run(`разворот ×0,5 при перцентиле базиса < ${t}`, K.pol(X_('rev', (I, j) => bp(I, j) < t, 0.5)));
  for (const t of [2, 4]) K.run(`разворот ×0,5 при базисе < ${t}%`, K.pol(X_('rev', (I, j) => b7(I, j) < t, 0.5)));
  for (const t of [2, 3]) for (const m of [0.5, 1.5]) K.run(`страх ×${m} при базисе < ${t}%`, K.pol(X_('fear', (I, j) => b7(I, j) < t, m)));
  for (const t of [12, 15]) K.run(`эйфория ×1,5 при базисе > ${t}%`, K.pol(X_('euph', (I, j) => b7(I, j) > t, 1.5)));
}
if (mode === 'eps') {
  const spec = process.argv[3] || 'buy,lt,3,1.5';
  const [fam, op, t, m] = spec.split(','); const test = (I, j) => (op === 'lt' ? b7(I, j) < +t : b7(I, j) > +t);
  K.run(`${spec} (все)`, K.pol(X_(fam, test, +m)));
  for (const [nm, [a, b]] of Object.entries(K.EPS)) { C.setWindow(a, b); K.run(`  без ${nm}`, K.pol(X_(fam, test, +m))); }
  C.setWindow('1900-01-01', '1900-01-02');
}
if (mode === 'g2') { // уточнение близких промахов grid: не крупным, мягче
  const nb = (I, j) => I.isbig[j] < 0.5;
  for (const t of [0.05, 0.1, 0.15]) for (const m of [1.25, 1.5, 2]) K.run(`покупки ×${m} при перцентиле базиса < ${t}, не крупные`, K.pol(X_('buy', (I, j) => bp(I, j) < t && nb(I, j), m)));
  for (const t of [10, 12, 15]) for (const m of [1.25, 1.5, 2]) K.run(`вершина ×${m} при базисе > ${t}%, не крупные`, K.pol(X_('top', (I, j) => b7(I, j) > t && nb(I, j), m)));
}
if (mode === 'g3') { // покупки ×m при низком перцентиле базиса — только альты (не крупные и не мемы); плато, эпизоды
  const al = (I, j) => I.isbig[j] < 0.5 && I.meme[j] < 0.5;
  for (const t of [0.05, 0.1, 0.15, 0.2]) for (const m of [1.25, 1.5, 2]) K.run(`покупки ×${m} при перцентиле базиса < ${t}, альты`, K.pol(X_('buy', (I, j) => bp(I, j) < t && al(I, j), m)));
  for (const [nm, [a, b]] of Object.entries(K.EPS)) { C.setWindow(a, b); K.run(`  ×1,5, < 0,1, альты, без ${nm}`, K.pol(X_('buy', (I, j) => bp(I, j) < 0.1 && al(I, j), 1.5))); }
  C.setWindow('1900-01-01', '1900-01-02');
}
if (mode === 'g4') { // кандидат: альты, перцентиль < 0,15, ×1,5 — без эпизодов и «только в году Y» (сколько независимых эпизодов дают прибавку)
  const al = (I, j) => I.isbig[j] < 0.5 && I.meme[j] < 0.5;
  for (const [nm, [a, b]] of Object.entries(K.EPS)) { C.setWindow(a, b); K.run(`  ×1,5, < 0,15, альты, без ${nm}`, K.pol(X_('buy', (I, j) => bp(I, j) < 0.15 && al(I, j), 1.5))); }
  C.setWindow('1900-01-01', '1900-01-02');
  for (let y = 2019; y <= 2026; y++) { const a = K.T(y + '-01-01'), b = K.T(y + '-12-31');
    K.run(`  только ${y}`, K.pol(X_('buy', (I, j) => bp(I, j) < 0.15 && al(I, j) && I.t[j] >= a && I.t[j] <= b, 1.5))); }
  // дни условия по месяцам
  const days = []; for (let t = K.T('2019-01-01'); t <= K.T('2026-11-30'); t++) { const v = K.at(K.M.c8_bp, t); if (v < 0.15) days.push(K.L.day(t).slice(0, 7)); }
  const cnt = {}; for (const d of days) cnt[d] = (cnt[d] || 0) + 1; console.log('месяцы с перцентилем базиса < 0,15 (дней):', Object.entries(cnt).map(([k, v]) => `${k}:${v}`).join(' '));
}
