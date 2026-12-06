/* c15 круг 5: перенос убытков в ETF-счёте (исправление); плато порогов продажи (от счёта × от позиции) при лимитах 10 / 15 / без лимита. */
const L = require('./c15_lib.js'); L.tee('r5');
const { POL, shadow, etf, evalRun, line, trackCfg } = L;
const y = 0;
const ref = evalRun((s) => shadow(POL.full, s, { y, key: 'full' }));
const sh = (s) => shadow(POL.full, s, { y, key: 'full' });
let nv = 0; const rows = [];
for (const Bm of [10, 15, 999]) for (const sell of [0.03, 0.06, 0.1]) for (const sellRel of [0.2, 0.3, 0.45, 0.6]) {
  nv++; const o = { th: 0.5, sell, sellRel };
  const r = line(`B${Bm} sell${sell} rel${sellRel}`, evalRun((s) => etf(trackCfg(Bm, sh(s), o), s, { y })), ref, { quiet: true });
  rows.push([Bm, r.h.dLmed + r.h.dLp10, r.s]);
}
for (const Bm of [10, 15, 999]) { console.log(`— B${Bm} (по подбору: Δлог мед + p10) —`); rows.filter((r) => r[0] === Bm).sort((a, b) => b[1] - a[1]).forEach(([, sc, s]) => console.log(sc.toFixed(3), s)); }
console.log('вариантов', nv);
