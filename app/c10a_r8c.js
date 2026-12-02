/* c10a круг 8в: фаза календаря продаж (день цикла, когда продаются путы) для p70, ρ 0,2, −20%, 14 дн и −10%, 7 дн: все фазы 0…d−1. */
const A = require('./c10a_lib.js'); A.tee('r8c'); require('./c10a_cal_apply.js')(A);
const hi = (p) => (X, j) => X.ind.c10_ivp[j] > p, SL = { sizeLock: 1, unlock: 1 };
for (const [p, m, d] of [[0.7, 0.2, 14], [0.7, 0.1, 7]]) { const v = [];
  for (let ph = 0; ph < d; ph++) { const D = A.delta(A.mkOpt({ idle: { rho: 0.2, m, d, every: d, phase: ph, protect: 1, when: hi(p) }, ...SL })); v.push([A.mean(D), Math.min(...A.COINS.map((c) => D[c].full)), Math.min(...A.COINS.flatMap((c) => [D[c].h1, D[c].h2]))]); }
  console.log(`p${p * 100} −${m * 100}% ${d}д: по фазам ср ${v.map((x) => A.f3(x[0])).join(' ')}`);
  console.log(`   худшая монета ${v.map((x) => A.f3(x[1])).join(' ')}`); console.log(`   худшая половина ${v.map((x) => A.f3(x[2])).join(' ')}`);
  const s = v.map((x) => x[0]).sort((a, b) => a - b); console.log(`   медиана ${A.f3(s[Math.floor(d / 2)])}, мин ${A.f3(s[0])}, фаз с каждой монетой > 0: ${v.filter((x) => x[1] > 0).length}/${d}, с половинами ≥ −0,01: ${v.filter((x) => x[2] >= -0.01).length}/${d}`); }
