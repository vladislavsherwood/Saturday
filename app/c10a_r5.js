/* c10a круг 5: плато и устойчивость кандидата «путы на долю ρ резерва при высокой IV» (idle + when c10_ivp > p, sizeLock + unlock, долг паники защищён).
   1) карта плато p × ρ × (страйк, срок); 2) для 3 опорных вариантов: цена (консервативная / без скоса / старое прокси IV), доход резерва «Earn», доход залога, без sizeLock,
   без каждого эпизода, без каждого года, только в году Y (вклад года), период DVOL (с 2021-04-01), просадка счёта. */
const A = require('./c10a_lib.js'); A.tee('r5'); const cal = require('./c10a_cal_apply.js'); cal(A);
const SL = { sizeLock: 1, unlock: 1 };
const mk = (p, rho, m, d, x = {}) => ({ idle: { rho, m, d, every: d, protect: 1, when: (X, j) => X.ind.c10_ivp[j] > p }, ...SL, ...x });
let nv = 0; const grid = [];
console.log('--- 1) плато (центральная цена): средняя Δ / min по монетам / min по половинам');
for (const p of [0.6, 0.7, 0.8]) { const row = []; for (const rho of [0.1, 0.2, 0.3]) for (const [m, d] of [[0.05, 7], [0.1, 7], [0.15, 7], [0.1, 14], [0.2, 14], [0.2, 30]]) {
  nv++; const D = A.delta(A.mkOpt(mk(p, rho, m, d))); const mn = Math.min(...A.COINS.map((c) => D[c].full)), mh = Math.min(...A.COINS.flatMap((c) => [D[c].h1, D[c].h2]));
  grid.push([p, rho, m, d, A.mean(D), mn, mh]); row.push(`ρ${rho} −${m * 100}%/${d}д ${A.f3(A.mean(D))}/${A.f3(mn)}/${A.f3(mh)}`); }
  console.log(`p${p * 100}: ` + row.join(' | ')); }
const ok = grid.filter((g) => g[4] >= 0.02 && g[5] > 0 && g[6] >= -0.01); console.log(`проходят п.1–2: ${ok.length} из ${grid.length}`);
const REF = [[0.7, 0.2, 0.1, 7], [0.7, 0.2, 0.2, 14], [0.8, 0.2, 0.2, 30]];
for (const [p, rho, m, d] of REF) {
  const nm = `p${p * 100} ρ${rho} −${m * 100}% ${d}д`; console.log(`\n=== ${nm}`);
  const show = (t, o, pr, y) => { nv++; const D = A.delta(A.mkOpt(o, pr), ['full', 'h1', 'h2'], y || 'tb'); console.log(A.line(t, D)); return D; };
  show('центральная', mk(p, rho, m, d));
  show('консервативная цена', mk(p, rho, m, d), 'cons');
  cal(A, true); show('без скоса', mk(p, rho, m, d)); cal(A);
  cal(A, false, null, 'k'); show('старое прокси k×RV30', mk(p, rho, m, d)); cal(A);
  show('доход Earn (и у основы)', mk(p, rho, m, d, { y: A.yEARN }), null, 'earn');
  show('залог с доходом векселей', mk(p, rho, m, d, { lockY: 1 }));
  show('без sizeLock/unlock', { idle: mk(p, rho, m, d).idle });
  const eps = []; for (const [e, w] of Object.entries(A.EPS)) { const D = A.delta(A.mkOpt(mk(p, rho, m, d, { off: A.offWin(w) })), ['full']); eps.push(`${e} ${A.f3(A.mean(D))}`); nv++; }
  console.log('без эпизода (ср Δ):', eps.join(' | '));
  const yrs = [], only = []; for (let y = 2015; y <= 2026; y++) { const a = A.T(`${y}-01-01`), b = A.T(`${y}-12-31`);
    const D1 = A.delta(A.mkOpt(mk(p, rho, m, d, { off: (X, i) => X.ind.t[i] >= a && X.ind.t[i] <= b })), ['full']); yrs.push(`${y} ${A.f3(A.mean(D1))}`);
    const D2 = A.delta(A.mkOpt(mk(p, rho, m, d, { off: (X, i) => !(X.ind.t[i] >= a && X.ind.t[i] <= b) })), ['full']); only.push(`${y} ${A.COINS.map((c) => A.f3(D2[c].full)).join('/')}`); nv += 2; }
  console.log('без года (ср Δ):', yrs.join(' | ')); console.log('только в году (B/E/S):', only.join(' | '));
  const D = A.delta(A.mkOpt(mk(p, rho, m, d, { from: A.fromDate('2021-04-01') })), ['full']); console.log('период DVOL (с 2021-04-01):', A.COINS.map((c) => `${c} ${A.f3(D[c].full)}`).join(' '));
  console.log('просадка счёта (основа → вариант):', A.XS.map((X) => `${X.name} ${(A.dd(X, A.mkOpt({})).dd * 100).toFixed(1)}% → ${(A.dd(X, A.mkOpt(mk(p, rho, m, d))).dd * 100).toFixed(1)}%`).join(' | '));
}
console.log('вариантов', nv);
