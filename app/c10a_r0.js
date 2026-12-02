/* c10a круг 1: воспроизведение — c10a_sim.edge без опционов = panicx_sim.edge (combo8-список + polW) на всех группах, сдвиги 0/1, части full/h1/h2 */
const N = require('./c9n_lib.js'); const { C, L, P, C8 } = N; const S = require('./c10a_sim.js');
let mx = 0, n = 0; const t0 = Date.now();
for (const g of ['sel', 'ex', 'rnd', 'mine']) for (const X of L.G[g]) for (const lag of [0, 1]) for (const part of ['full', 'h1', 'h2']) {
  const a = P.edge(X, C8, lag, part, false, C.polW).e, b = S.edge(X, C8, lag, part, C.polW, null).e; mx = Math.max(mx, Math.abs(Math.log1p(a / 100) - Math.log1p(b / 100))); n++; }
console.log('прогонов', n, 'наибольшее расхождение лога', mx, 'с', ((Date.now() - t0) / 1000).toFixed(1));
