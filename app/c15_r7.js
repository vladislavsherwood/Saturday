/* c15 круг 7: точка A (лимит 10; покупка при разрыве > 0,25 M; продажа, если разрыв > 3% счёта и > 60% позиции ETF) — устойчивость:
   день запаздывания сигнала, тень со сдвигом исполнения 1, доход на кэш 4%, взнос $3000 и тариф ZERO, лимит 15 с комиссией One+ после 10-й. */
const L = require('./c15_lib.js'); L.tee('r7');
const { POL, shadow, etf, evalRun, line, trackCfg, ONEPLUS, ZERO } = L;
const A = { th: 0.25, sell: 0.03, sellRel: 0.6 };
let nv = 0;
for (const y of [0, 0.04]) {
  console.log(`=== кэш ${y * 100}% ===`);
  const ref = evalRun((s) => shadow(POL.full, s, { y, key: 'full' }));
  const sh = (s, lag = 0) => shadow(POL.full, s, { y, lag, key: 'full' });
  const R = (nm, f) => { nv++; return line(nm, evalRun(f), ref); };
  R('A лимит 10', (s) => etf(trackCfg(10, sh(s), A), s, { y }));
  R('A лимит 10, сигнал на день позже', (s) => etf(trackCfg(10, sh(s), { ...A, dayLag: 1 }), s, { y }));
  R('A лимит 10, тень сдвиг 1', (s) => etf(trackCfg(10, sh(s, 1), A), s, { y }));
  R('A лимит 15 (11–15-я: 0,3%, мин $24)', (s) => etf(trackCfg(15, sh(s), A), s, { y, fee: ONEPLUS }));
  R('A без лимита', (s) => etf(trackCfg(999, sh(s), A), s, { y }));
  R('A лимит 10, тариф ZERO (0,1%, мин $2)', (s) => etf(trackCfg(10, sh(s), A), s, { y, fee: ZERO }));
}
{ const y = 0, M = 3000; console.log('=== взнос $3000 ===');
  const ref = evalRun((s) => shadow(POL.full, s, { y, M, key: 'full' }));
  nv++; line('A лимит 10, M 3000', evalRun((s) => etf(trackCfg(10, shadow(POL.full, s, { y, M, key: 'full' }), A), s, { y, M })), ref);
  nv++; line('A лимит 10, M 3000, ZERO', evalRun((s) => etf(trackCfg(10, shadow(POL.full, s, { y, M, key: 'full' }), A), s, { y, M, fee: ZERO })), ref);
}
console.log('вариантов', nv);
