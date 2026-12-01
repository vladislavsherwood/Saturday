// c9n, круг 1 (проверка стенда): пошаговый генератор = panicx_sim.edge для каждой монеты (full и h2, сдвиги 0/1)
const N = require('./c9n_lib.js'), { L, C, P } = N; const PT = require('./c9n_port.js');
N.tee('r1_check');
let mx = 0, n = 0;
for (const g of ['sel', 'ex', 'rnd', 'n100']) for (const X of L.G[g]) for (const lag of [0, 1]) for (const part of ['full', 'h2']) {
  const e = P.edge(X, C.mini, lag, part, false, N.POLU).e; const i0 = part === 'h2' ? Math.floor(X.n / 2) : 0;
  const s = PT.mk(X, C.mini, lag, i0, N.POLU); while (s.step(10)); const e2 = (s.val / s.dca - 1) * 100;
  mx = Math.max(mx, Math.abs(Math.log1p(e / 100) - Math.log1p(e2 / 100))); n++;
}
console.log('прогонов', n, 'наибольшее расхождение лог итога', mx.toExponential(2));
