/* c10a круг 8б: окрестность варианта −20% / 14 дн на тех же наборах (BTC/ETH/SOL; крупные XRP…BCH; прочие чистые ≥ 3 лет): p 0,6 / 0,7 / 0,8 × страйк −15 / −20 / −25% × срок 10 / 14 / 21 дн, ρ 0,2. */
const A = require('./c10a_lib.js'); A.tee('r8b'); require('./c10a_cal_apply.js')(A);
const pf = require('./c9n_pf.js');
const hi = (p) => (X, j) => X.ind.c10_ivp[j] > p, SL = { sizeLock: 1, unlock: 1 };
const BIG = ['XRP', 'BNB', 'ADA', 'LTC', 'TRX', 'BCH'].map((n) => A.C.BY[n]);
const seen = new Set(); const REST = []; for (const g of ['ex', 'rnd', 'n100']) for (const X of A.L.G[g]) if (!seen.has(X.name) && !pf.badWick(X) && X.n >= 1095) { seen.add(X.name); REST.push(X); }
const st = (D, Xs, pt = 'full') => { const v = Xs.map((X) => D[X.name][pt]); return [v.reduce((s, x) => s + x, 0) / v.length, v.filter((x) => x > 1e-9).length, v.filter((x) => x < -1e-9).length]; };
let pass = 0, n = 0;
for (const p of [0.6, 0.7, 0.8]) for (const m of [0.15, 0.2, 0.25]) for (const d of [10, 14, 21]) {
  const o = A.mkOpt({ idle: { rho: 0.2, m, d, every: d, protect: 1, when: hi(p) }, ...SL }); n++;
  const D3 = A.delta(o), mn = Math.min(...A.COINS.map((c) => D3[c].full)), mh = Math.min(...A.COINS.flatMap((c) => [D3[c].h1, D3[c].h2]));
  const DB = A.deltaX(o, BIG), b = st(DB, BIG), b2 = st(DB, BIG, 'h2'), DR = A.deltaX(o, REST, ['full']), r = st(DR, REST);
  const ok = A.mean(D3) >= 0.02 && mn > 0 && mh >= -0.01 && b[0] >= 0 && b[1] >= b[2]; if (ok) pass++;
  console.log(`p${p * 100} −${m * 100}% ${d}д | B/E/S ср ${A.f3(A.mean(D3))} min ${A.f3(mn)} половины min ${A.f3(mh)} | крупные ${A.f3(b[0])} ${b[1]}/${b[2]} (h2 ${A.f3(b2[0])} ${b2[1]}/${b2[2]}) | прочие ${A.f3(r[0])} ${r[1]}/${r[2]} ${ok ? '✔' : '✗'}`);
}
console.log(`проходят п.1, 2, 8: ${pass} из ${n}`);
