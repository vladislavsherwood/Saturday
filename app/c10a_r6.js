/* c10a круг 6: откуда прибавка путов при высокой IV (p70, ρ 0,2, −10%, 7 дн и соседи).
   (1) разложение: премии, выплаты, выкупы, число исполнений; (2) контроль «честная цена»: IV = будущая реализованная вол за срок опциона, без скоса, спреда и комиссий
   (премии за риск нет — остаётся только «больше монеты после паники»); (3) контроль «лимитная заявка −10% на 7 дн на ρ резерва» без премии (покупка просадки);
   (4) без спреда и комиссий (верхняя граница). */
const A = require('./c10a_lib.js'); A.tee('r6'); require('./c10a_cal_apply.js')(A);
const hi = (p) => (X, j) => X.ind.c10_ivp[j] > p;
const SL = { sizeLock: 1, unlock: 1 };
const fairIV = (X, i, z, cp, d) => { const c = X.c, n = Math.max(2, Math.round(d)); let s = 0, k = 0; for (let q = i + 1; q <= Math.min(X.n - 1, i + n); q++) { const r = Math.log(c[q] / c[q - 1]); s += r * r; k++; } return k ? Math.max(0.05, Math.sqrt((s / k) * 365)) : 0.5; };
for (const [p, rho, m, d] of [[0.7, 0.2, 0.1, 7], [0.7, 0.2, 0.2, 14], [0.8, 0.2, 0.2, 30]]) {
  const nm = `p${p * 100} ρ${rho} −${m * 100}% ${d}д`, idle = { rho, m, d, every: d, protect: 1, when: hi(p) };
  console.log(`\n=== ${nm}`);
  for (const X of A.XS) { const D = {}; A.S.edge(X, A.C8, 0, 'full', A.pol, A.mkOpt({ idle, ...SL }), D); const f = (v) => Math.round(v || 0);
    console.log(`${X.name}: продано путов ${D.nP || 0}, премия ${f(D.prem)}, выплаты по исполнению ${f(D.pay)} (исполнено ${D.asP || 0}), выкуп ${f(D.bb)}; чистый доход опционов ${f((D.prem || 0) - (D.pay || 0) - (D.bb || 0))} (взносы за историю ${f(X.n * 10)})`); }
  console.log(A.line('кандидат', A.delta(A.mkOpt({ idle, ...SL }))));
  console.log(A.line('честная цена (контроль)', A.delta(A.mkOpt({ idle, ...SL, iv: fairIV, spr: () => 0 }))));
  console.log(A.line('без спреда (комиссия есть)', A.delta(A.mkOpt({ idle, ...SL, spr: () => 0 }))));
  console.log(A.line('лимитка −m на d дн (контроль)', A.delta(A.mkOpt({ lim: { rho, m, d, every: d, when: hi(p) } }))));
}
