/* c15 круг 14 (без налога, стейкинг): точка B (th 0,25 M, продажа > 1% счёта и > 65% позиции) — прибавка стейкинга, сетка доходов и TER,
   покупка ожидающих денег заранее (pre), веса BTC/ETH/SOL. */
const L = require('./c15_lib.js'); L.tee('r14');
const { POL, shadow, etf, evalRun, line, trackCfg, dcaCfg } = L;
const Bp = { th: 0.25, sell: 0.01, sellRel: 0.65, tax: 0 };
let nv = 0; const R = (nm, E, ref) => { nv++; return line(nm, E, ref); };
for (const y of [0, 0.04]) {
  console.log(`\n=== кэш ${y * 100}% ===`);
  const ref0 = evalRun((s) => shadow(POL.full, s, { y, key: 'full' }));
  console.log('— к полной combo8 без стейкинга —');
  R('combo8 со стейкингом монет (ETH 2,5 / SOL 6)', evalRun((s) => shadow(POL.full, s, { y, stk: [0, 0.025, 0.06], key: 'full' })), ref0);
  R('ETF B без стейкинга', evalRun((s) => etf(trackCfg(10, shadow(POL.full, s, { y, key: 'full' }), Bp), s, { y })), ref0);
  for (const [e, so] of [[0.02, 0.05], [0.025, 0.06], [0.03, 0.07]]) for (const tr of [0.0025, 0.0075]) {
    const stk = [0, e, so];
    R(`ETF B стейкинг ETH ${e * 100}/SOL ${so * 100}, TER ${tr * 100}%`, evalRun((s) => etf(trackCfg(10, shadow(POL.full, s, { y, stk, key: 'full' }), Bp), s, { y, stk, terK: [0.0025, tr, tr] })), ref0);
  }
  const STK = [0, 0.025, 0.06], refS = evalRun((s) => shadow(POL.full, s, { y, stk: STK, key: 'full' })), shS = (s, o = {}) => shadow(POL.full, s, { y, stk: STK, key: 'full', ...o });
  console.log('— к combo8 со стейкингом монет —');
  R('ETF B стейкинг (2,5/6, TER 0,25)', evalRun((s) => etf(trackCfg(10, shS(s), Bp), s, { y, stk: STK })), refS);
  R('ETF B стейкинг, лимит 15', evalRun((s) => etf(trackCfg(15, shS(s), Bp), s, { y, stk: STK })), refS);
  R('ETF B стейкинг, без лимита', evalRun((s) => etf(trackCfg(999, shS(s), Bp), s, { y, stk: STK })), refS);
  for (const pre of [0.5, 1]) R(`ETF B стейкинг + заранее ${pre} взноса`, evalRun((s) => etf(trackCfg(10, shS(s), { ...Bp, pre }), s, { y, stk: STK })), refS);
  R('ETF без продаж, стейкинг', evalRun((s) => etf(trackCfg(10, shS(s), { ...Bp, sellRel: 1.01 }), s, { y, stk: STK })), refS);
  dcaCfg.w = [1, 1, 1]; R('DCA-10, стейкинг', evalRun((s) => etf(dcaCfg(10, [0, 7, 14]), s, { y, stk: STK })), refS);
  console.log('— веса BTC/ETH/SOL (эталон — combo8 с теми же весами, стейкинг) —');
  for (const w of [[1, 1, 1], [2, 3, 3], [2, 1, 1], [1, 1, 2], [1, 2, 1]]) {
    const rw = evalRun((s) => shadow(POL.full, s, { y, stk: STK, w, key: 'full' }));
    R(`combo8 веса ${w} (к весам 1,1,1)`, rw, refS);
    R(`ETF B веса ${w} (к combo8 с этими весами)`, evalRun((s) => etf(trackCfg(10, shadow(POL.full, s, { y, stk: STK, w, key: 'full' }), Bp), s, { y, stk: STK })), rw);
  }
}
console.log('вариантов', nv);
