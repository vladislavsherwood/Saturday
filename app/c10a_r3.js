/* c10a круг 3: постоянная продажа путов на часть резерва в ожидании («колесо» без коллов): раз в d дней — путы на долю ρ резерва (с уже заложенным), страйк −m, срок d;
   долг отложенной паники не закладывается (protect). Варианты: размер покупок combo8 от всего резерва с выкупом путов при нехватке (sizeLock + unlock); только при высокой IV;
   только при низкой IV; доход залога как у резерва (lockY 1, напр. USYC на Deribit с 2025). */
const A = require('./c10a_lib.js'); A.tee('r3'); require('./c10a_cal_apply.js')(A);
let nv = 0; const res = [];
const go = (nm, o, pr) => { nv++; const d = A.delta(A.mkOpt(o, pr)); res.push([nm, A.mean(d), d]); console.log(A.line(nm, d)); return d; };
for (const sl of [0, 1]) for (const rho of [0.05, 0.1, 0.2]) for (const [m, d] of [[0.2, 30], [0.3, 30], [0.4, 30], [0.1, 7], [0.2, 7]])
  go(`путы ρ${rho} −${m * 100}% ${d}д${sl ? ' sl' : ''}`, { idle: { rho, m, d, every: d, protect: 1 }, sizeLock: sl, unlock: sl });
for (const [m, d] of [[0.2, 30], [0.3, 30], [0.1, 7]]) {
  go(`путы ρ0.1 −${m * 100}% ${d}д sl IV>p80`, { idle: { rho: 0.1, m, d, every: d, protect: 1, when: (X, j) => X.ind.c10_ivp[j] > 0.8 }, sizeLock: 1, unlock: 1 });
  go(`путы ρ0.1 −${m * 100}% ${d}д sl IV<p30`, { idle: { rho: 0.1, m, d, every: d, protect: 1, when: (X, j) => X.ind.c10_ivp[j] < 0.3 }, sizeLock: 1, unlock: 1 });
  go(`путы ρ0.1 −${m * 100}% ${d}д sl lockY`, { idle: { rho: 0.1, m, d, every: d, protect: 1 }, sizeLock: 1, unlock: 1, lockY: 1 });
}
console.log('вариантов', nv, '; лучшие:', res.sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0] + ' ' + A.f3(x[1])).join('; '));
