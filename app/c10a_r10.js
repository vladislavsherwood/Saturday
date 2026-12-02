/* c10a круг 10: итоговая проверка кандидата «дневная лесенка путов при высокой IV» (IV > p80 за 365 дн, ρ 0,3, страйк −20%, срок 14 дн, транш ρ/14 резерва в день; sizeLock + unlock;
   долг паники защищён) по всем пунктам критерия; монеты пользователя BTC/ETH/SOL до/после; сумма у пользователя и минимальные контракты Deribit; что механизм предлагал бы сегодня. */
const A = require('./c10a_lib.js'); A.tee('r10'); const cal = require('./c10a_cal_apply.js'); cal(A);
const hi = (p) => (X, j) => X.ind.c10_ivp[j] > p, SL = { sizeLock: 1, unlock: 1 };
const P0 = { p: 0.8, rho: 0.3, m: 0.2, d: 14 };
const mk = (x = {}, q = P0) => ({ idle: { rho: q.rho, m: q.m, d: q.d, every: 1, ladder: 1, protect: 1, when: hi(q.p) }, ...SL, ...x });
const L = (t, o, pr, y) => { const D = A.delta(A.mkOpt(o, pr), ['full', 'h1', 'h2'], y || 'tb'); console.log(A.line(t, D)); return D; };
console.log('=== 1–2. итог и половины');
L('кандидат', mk());
console.log('=== 6. цена / IV / доход резерва / соседи');
L('консервативная цена', mk(), 'cons'); cal(A, true); L('без скоса', mk()); cal(A); cal(A, false, null, 'k'); L('старое прокси k×RV30', mk()); cal(A);
L('доход Earn у обоих', mk({ y: A.yEARN }), null, 'earn'); L('залог с доходом', mk({ lockY: 1 })); L('без sizeLock/unlock', { idle: mk().idle });
for (const q of [{ ...P0, p: 0.7 }, { ...P0, rho: 0.2 }, { ...P0, m: 0.15 }, { ...P0, m: 0.25 }, { ...P0, d: 21 }, { ...P0, d: 10 }]) L(`сосед p${q.p * 100} ρ${q.rho} −${q.m * 100}% ${q.d}д`, mk({}, q));
console.log('=== 3. без эпизода');
console.log(Object.entries(A.EPS).map(([e, w]) => { const D = A.delta(A.mkOpt(mk({ off: A.offWin(w) })), ['full']); return `${e} ${A.f3(A.mean(D))} (${A.COINS.map((c) => A.f3(D[c].full)).join('/')})`; }).join(' | '));
console.log('=== 4. годы');
const yrs = [], only = [];
for (let y = 2015; y <= 2026; y++) {
  const a = A.T(`${y}-01-01`), b = A.T(`${y}-12-31`);
  const D1 = A.delta(A.mkOpt(mk({ off: (X, i) => X.ind.t[i] >= a && X.ind.t[i] <= b })), ['full']); yrs.push(`${y} ${A.f3(A.mean(D1))}`);
  const D2 = A.delta(A.mkOpt(mk({ off: (X, i) => !(X.ind.t[i] >= a && X.ind.t[i] <= b) })), ['full']); only.push(`${y} ${A.COINS.map((c) => A.f3(D2[c].full)).join('/')}`);
}
console.log('без года:', yrs.join(' | ')); console.log('только в году (B/E/S):', only.join(' | '));
console.log('=== 5. период DVOL (старт 2021-04-01) и старт 2025-01-01');
for (const s of ['2021-04-01', '2025-01-01']) { const D = A.delta(A.mkOpt(mk({ from: A.fromDate(s) })), ['full']); console.log(s, A.COINS.map((c) => `${c} ${A.f3(D[c].full)}`).join(' ')); }
console.log('=== 7. хвост');
const W = { '2018-02': ['2018-01-15', '2018-04-15'], '2018-11': ['2018-11-01', '2019-01-31'], '2020-03': ['2020-02-20', '2020-04-30'], '2021-05': ['2021-04-15', '2021-07-31'], '2022-05 LUNA': ['2022-05-01', '2022-07-15'], '2022-11 FTX': ['2022-11-01', '2022-12-31'], '2024-08': ['2024-07-20', '2024-09-15'], '2025-10': ['2025-10-01', '2025-11-30'] };
const onlyW = (a, b) => { const ta = A.T(a), tb = A.T(b); return (X, i) => !(X.ind.t[i] >= ta && X.ind.t[i] <= tb); };
console.log(Object.entries(W).map(([k, [a, b]]) => { const D = A.delta(A.mkOpt(mk({ off: onlyW(a, b) })), ['full']); return `${k} ${A.COINS.map((c) => A.f3(D[c].full)).join('/')}`; }).join(' | '));
for (const X of A.XS) {
  const D = { tr: [] }; A.S.edge(X, A.C8, 0, 'full', A.pol, A.mkOpt(mk()), D); const B = { tr: [] }; A.S.edge(X, A.C8, 0, 'full', A.pol, A.mkOpt({}), B);
  const v = D.tr.map(([i, c, l, u, lb]) => [i, c + l + u * X.c[i] - lb, l, c + l]), bv = B.tr.map(([i, c, l, u]) => c + l + u * X.c[i]);
  let mx = [0, 0]; for (const [i, val, l] of v) if (val > 0 && l / val > mx[0]) mx = [l / val, i];
  let wk = [0, 0]; for (let k = 7; k < v.length; k++) { const r = ((v[k][1] - v[k - 7][1]) - (bv[k] - bv[k - 7])) / v[k - 7][1]; if (r < wk[0]) wk = [r, v[k][0]]; }
  let act = 0, lk = 0, lr = 0; for (const [, val, l, res] of v) { if (l > 0) { act++; lk += l / val; lr += l / res; } }
  const g = (gg) => Math.max(0, 1 - (1 - gg) / (1 - P0.m));
  console.log(`${X.name}: дней с открытыми путами ${act} из ${v.length} (${((act / v.length) * 100).toFixed(0)}%); залог в эти дни в среднем ${((lk / Math.max(1, act)) * 100).toFixed(1)}% счёта (${((lr / Math.max(1, act)) * 100).toFixed(1)}% резерва); наибольший ${(mx[0] * 100).toFixed(1)}% счёта (${A.day(X.ind.t[mx[1]])}): гэп −30% → −${(mx[0] * g(0.3) * 100).toFixed(1)}% счёта, −50% → −${(mx[0] * g(0.5) * 100).toFixed(1)}%; худшая неделя «вариант − основа» ${(wk[0] * 100).toFixed(2)}% (${A.day(X.ind.t[wk[1]])}); просадка ${(A.dd(X, A.mkOpt({})).dd * 100).toFixed(1)} → ${(A.dd(X, A.mkOpt(mk())).dd * 100).toFixed(1)}%`);
}
console.log('=== монеты пользователя (худший сдвиг; итог к DCA, ×)');
for (const s of [null, '2021-04-01', '2025-01-01']) {
  const row = [];
  for (const X of A.XS) { const o = A.mkOpt(mk({ from: s ? A.fromDate(s) : null })); const b = A.base(X, 'full', 'tb', o.from), x = A.worst(X, 'full', o); row.push(`${X.name} ×${Math.exp(b).toFixed(2)} → ×${Math.exp(x).toFixed(2)} (${A.f3(x - b)})`); }
  console.log(`старт ${s || 'начало истории'}: ` + row.join(' | '));
}
// сумма у пользователя: взнос $/день BTC 2, ETH 3, SOL 3 со старта 2025-01-01 — резерв и транш на конец истории; минимальные контракты Deribit (USDC-опционы): BTC 0,01, ETH 0,1, SOL 10
const USD = { BTC: 2, ETH: 3, SOL: 3 }, MIN = { BTC: 0.01, ETH: 0.1, SOL: 10 };
for (const X of A.XS) {
  const D = { tr: [] }; const o = A.mkOpt(mk({ from: A.fromDate('2025-01-01') })); A.S.edge(X, A.C8, 0, 'full', A.pol, o, D); const k = USD[X.name] / 10;
  const last = D.tr[D.tr.length - 1], res = (last[1] + last[2]) * k, p = X.c[X.n - 1], minUsd = MIN[X.name] * p * (1 - P0.m);
  let mres = 0; for (const t of D.tr) mres = Math.max(mres, (t[1] + t[2]) * k);
  console.log(`${X.name}: взнос $${USD[X.name]}/день с 2025-01-01 → резерв на ${A.day(X.ind.t[X.n - 1])} ≈ $${res.toFixed(0)} (макс. $${mres.toFixed(0)}); ρ·резерв = $${(P0.rho * res).toFixed(0)}, дневной транш $${((P0.rho * res) / P0.d).toFixed(0)}; мин. контракт пута −20% ≈ $${minUsd.toFixed(0)} залога → резерв нужен ≥ $${(minUsd / P0.rho).toFixed(0)} (одна продажа на 14 дн) / ≥ $${((minUsd * P0.d) / P0.rho).toFixed(0)} (дневная лесенка)`);
}
console.log('=== сегодня (конец данных стенда) — перцентиль своей IV за 365 дн');
for (const X of A.XS) { const i = X.n - 1; console.log(`${X.name} ${A.day(X.ind.t[i])}: ATM ${(A.ATM().get(X.name)[i] * 100).toFixed(1)}%, перцентиль ${X.ind.c10_ivp[i].toFixed(2)} → ${X.ind.c10_ivp[i] > P0.p ? 'ПРОДАВАТЬ путы' : 'не продавать'}; макс. перцентиль за последние 30 дн ${Math.max(...Array.from(X.ind.c10_ivp.slice(i - 29, i + 1))).toFixed(2)}`); }
