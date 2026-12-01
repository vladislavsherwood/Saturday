/* c8, круг 8б: уточнение близких промахов круга 8 — покупки крупнее при согласии нескольких правил покупки; продажи крупнее при согласии 2+ семей продаж;
   продажи крупнее при спокойном BTC (вол 30 дн < 40). Формы: не мемы / не крупные / возраст > 365. Лог scratchpad/c8/r8b.txt */
const K = require('./c8_lib.js'), { C } = K;
const mode = process.argv[2] || 'buy';
K.tee('r8b_' + mode);
const RU = C.mini.rules;
const ok = (r, I, j) => r.conds.every((cd) => { const v = I[cd.ind][j]; return cd.op === '<' ? v < cd.v : v > cd.v; });
const SF = ['fear', 'fund', 'qt', 'top', 'pump', 'alt', 'euph'];
const nSell = (I, j) => { const s = new Set(); for (const r of RU) if (r.act < 0 && SF.includes(r.f) && ok(r, I, j)) s.add(r.f); return s.size; };
const nBuy = (I, j) => { let n = 0; for (const r of RU) if (r.f === 'buy' && ok(r, I, j)) n++; return n; };
const S = (test, m) => (ctx, f, a) => (a < 0 && SF.includes(f) && test(ctx.X.ind, ctx.j) ? K.sell(a, m) : a);
const B = (test, m) => (ctx, f, a) => (a > 1 && f === 'buy' && test(ctx.X.ind, ctx.j) ? K.buy(a, m) : a);
const nm = (I, j) => I.meme[j] < 0.5, nb = (I, j) => I.isbig[j] < 0.5, old = (I, j) => I.age[j] > 365;
const FORMS = [['все', () => true], ['не мемы', nm], ['не крупные', nb], ['возраст > 365', old], ['не мемы, возраст > 365', (I, j) => nm(I, j) && old(I, j)]];
if (mode === 'buy') for (const k of [2, 3, 4]) for (const m of [1.25, 1.5, 2]) for (const [fn, fo] of FORMS.slice(1, 2).concat(FORMS.slice(3))) K.run(`покупки ×${m}, ≥ ${k} правил покупки, ${fn}`, K.pol(B((I, j) => nBuy(I, j) >= k && fo(I, j), m)));
if (mode === 'sell') for (const k of [2, 3]) for (const m of [1.25, 1.5]) for (const [fn, fo] of FORMS.slice(1)) K.run(`продажи ×${m}, ≥ ${k} семей, ${fn}`, K.pol(S((I, j) => nSell(I, j) >= k && fo(I, j), m)));
if (mode === 'vol') for (const t of [35, 40, 45]) for (const m of [1.25, 1.5]) for (const [fn, fo] of FORMS.slice(1)) K.run(`продажи ×${m} при вол BTC < ${t}, ${fn}`, K.pol(S((I, j) => I.op_rv30[j] < t && fo(I, j), m)));
if (mode === 'vol2') { // контроль: все продажи ×m всегда; порог вол 50/60; причины строгой
  const nb = (I, j) => I.isbig[j] < 0.5, old = (I, j) => I.age[j] > 365;
  for (const m of [1.25, 1.5]) { const r = K.run(`контроль: все продажи ×${m} всегда`, K.pol(S(() => true, m)), { quiet: true }); console.log(r.s.slice(0, 200), '|', r.w); }
  for (const t of [45, 50, 60]) for (const m of [1.25, 1.5]) { const r = K.run(`продажи ×${m} при вол BTC < ${t}, возраст > 365`, K.pol(S((I, j) => I.op_rv30[j] < t && old(I, j), m)), { quiet: true }); console.log(r.s.slice(0, 200), '|', r.w); }
  for (const t of [45, 50, 60]) { const r = K.run(`продажи ×0,5 при вол BTC > ${t}`, K.pol(S((I, j) => I.op_rv30[j] > t, 0.5)), { quiet: true }); console.log(r.s.slice(0, 200), '|', r.w); }
}
if (mode === 'eps') { // кандидат У: покупки ×1,5 при ≥ 4 совпавших правилах покупки, не мемы — плато k 3/4/5, эпизоды, годы
  for (const k of [3, 4, 5]) for (const m of [1.25, 1.5, 2]) K.run(`покупки ×${m}, ≥ ${k} правил покупки, не мемы`, K.pol(B((I, j) => nBuy(I, j) >= k && nm(I, j), m)));
  const F = (ctx, f, a) => (ctx.X.ind.c7_out[ctx.j] > 0.5 ? B((I, j) => nBuy(I, j) >= 4 && nm(I, j), 1.5)(ctx, f, a) : a);
  for (const [e, [a, b]] of Object.entries(K.EPS)) { C.setWindow(a, b); K.run(`  без ${e}`, K.pol(F)); }
  C.setWindow('1900-01-01', '1900-01-02');
  for (let y = 2018; y <= 2026; y++) { const a = K.T(y + '-01-01'), b = K.T(y + '-12-31'); K.run(`  только ${y}`, K.pol((ctx, f, x) => (ctx.X.ind.t[ctx.j] >= a && ctx.X.ind.t[ctx.j] <= b ? F(ctx, f, x) : x))); }
  // какие правила покупки совпадают в такие дни (отбор + экзамен + 50 случ.)
  const cnt = {}, mon = {}; for (const g of ['sel', 'ex', 'rnd']) for (const X of K.L.G[g]) for (let j = 0; j < X.n; j++) { if (nBuy(X.ind, j) >= 4) { const d = K.L.day(X.ind.t[j]).slice(0, 7); mon[d] = (mon[d] || 0) + 1; RU.forEach((r, q) => { if (r.f === 'buy' && ok(r, X.ind, j)) cnt[q] = (cnt[q] || 0) + 1; }); } }
  console.log('месяцы (монето-дни) с ≥ 4 правилами покупки:', Object.entries(mon).sort().map(([a, b]) => `${a}:${b}`).join(' '));
  console.log('какие правила покупки (индекс мини: число дней):', JSON.stringify(cnt));
}
if (mode === 'ctl') { // контроль: все покупки ×m не мемам (без условия согласия); кандидат k = 3 — эпизоды и годы
  for (const m of [1.25, 1.5, 2]) K.run(`контроль: все покупки ×${m}, не мемы`, K.pol(B((I, j) => nm(I, j), m)));
  for (const m of [1.5]) K.run(`контроль: покупки ×${m}, ровно 1–2 правила, не мемы`, K.pol(B((I, j) => nBuy(I, j) <= 2 && nm(I, j), m)));
  const F = (ctx, f, a) => (ctx.X.ind.c7_out[ctx.j] > 0.5 ? B((I, j) => nBuy(I, j) >= 3 && nm(I, j), 1.5)(ctx, f, a) : a);
  K.run('У: покупки ×1,5 при ≥ 3 правилах покупки, не мемы', K.pol(F));
  for (const [e, [a, b]] of Object.entries(K.EPS)) { C.setWindow(a, b); K.run(`  без ${e}`, K.pol(F)); }
  C.setWindow('1900-01-01', '1900-01-02');
  for (let y = 2018; y <= 2026; y++) { const a = K.T(y + '-01-01'), b = K.T(y + '-12-31'); K.run(`  только ${y}`, K.pol((ctx, f, x) => (ctx.X.ind.t[ctx.j] >= a && ctx.X.ind.t[ctx.j] <= b ? F(ctx, f, x) : x))); }
}
