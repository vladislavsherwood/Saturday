/* c10a круг 9: фаза календаря. Продажа раз в d дней зависит от дня цикла (к. 8в: у −20% / 14 дн средняя по 14 фазам +0,030, мин −0,005; фаза 0 — лучшая).
   Механизм без фазы — «лесенка»: каждый день транш ρ/d резерва (страйк −m, срок d), всего в работе ≤ ρ резерва; и недельная лесенка (раз в 7 дн транш ρ·7/d) по всем фазам.
   Плато лесенки; для лучших — цена, эпизоды, годы, DVOL, обобщение (крупные, прочие чистые). */
const A = require('./c10a_lib.js'); A.tee('r9'); require('./c10a_cal_apply.js')(A);
const pf = require('./c9n_pf.js');
const hi = (p) => (X, j) => X.ind.c10_ivp[j] > p, SL = { sizeLock: 1, unlock: 1 };
const BIG = ['XRP', 'BNB', 'ADA', 'LTC', 'TRX', 'BCH'].map((n) => A.C.BY[n]);
const seen = new Set(); const REST = []; for (const g of ['ex', 'rnd', 'n100']) for (const X of A.L.G[g]) if (!seen.has(X.name) && !pf.badWick(X) && X.n >= 1095) { seen.add(X.name); REST.push(X); }
const st = (D, Xs, pt = 'full') => { const v = Xs.map((X) => D[X.name][pt]); return [v.reduce((s, x) => s + x, 0) / v.length, v.filter((x) => x > 1e-9).length, v.filter((x) => x < -1e-9).length]; };
const lad = (p, rho, m, d, every = 1, x = {}) => ({ idle: { rho, m, d, every, ladder: 1, protect: 1, when: hi(p), ...x }, ...SL });
let nv = 0; const cand = [];
console.log('--- плато дневной лесенки: B/E/S ср / худшая монета / худшая половина | крупные | прочие');
for (const p of [0.6, 0.7, 0.8]) for (const rho of [0.1, 0.2, 0.3]) for (const [m, d] of [[0.1, 7], [0.15, 14], [0.2, 14], [0.25, 14], [0.2, 30]]) {
  nv++; const o = A.mkOpt(lad(p, rho, m, d)); const D = A.delta(o), mn = Math.min(...A.COINS.map((c) => D[c].full)), mh = Math.min(...A.COINS.flatMap((c) => [D[c].h1, D[c].h2]));
  const b = st(A.deltaX(o, BIG), BIG), r = st(A.deltaX(o, REST, ['full']), REST); const ok = A.mean(D) >= 0.02 && mn > 0 && mh >= -0.01 && b[0] >= 0 && b[1] >= b[2];
  cand.push([p, rho, m, d, A.mean(D), ok]);
  console.log(`p${p * 100} ρ${rho} −${m * 100}% ${d}д: ${A.f3(A.mean(D))} / ${A.f3(mn)} / ${A.f3(mh)} | B ${A.f3(D.BTC.full)} E ${A.f3(D.ETH.full)} S ${A.f3(D.SOL.full)} | крупные ${A.f3(b[0])} ${b[1]}/${b[2]} | прочие ${A.f3(r[0])} ${r[1]}/${r[2]} ${ok ? '✔' : '✗'}`);
}
console.log(`проходят п.1, 2, 8: ${cand.filter((c) => c[5]).length} из ${cand.length}`);
console.log('--- недельная лесенка −20% / 14 дн, ρ 0,2, p70: все 7 фаз');
{ const v = []; for (let ph = 0; ph < 7; ph++) { const D = A.delta(A.mkOpt(lad(0.7, 0.2, 0.2, 14, 7, { phase: ph }))); v.push(`${A.f3(A.mean(D))} (min ${A.f3(Math.min(...A.COINS.map((c) => D[c].full)))}, h ${A.f3(Math.min(...A.COINS.flatMap((c) => [D[c].h1, D[c].h2])))})`); nv++; } console.log(v.join(' | ')); }
console.log('вариантов', nv);
