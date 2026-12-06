/* c15 круг 8: сбор налогового убытка (продать ETF в минусе и купить такой же ETF другого эмитента: 2 сделки из 10); строки «после ликвидации всего на конце». */
const L = require('./c15_lib.js'); L.tee('r8');
const { POL, shadow, etf, evalRun, line, trackCfg, dcaCfg } = L;
const A = { th: 0.25, sell: 0.03, sellRel: 0.6 };
const y = 0;
const ref = evalRun((s) => shadow(POL.full, s, { y, key: 'full' }));
const sh = (s) => shadow(POL.full, s, { y, key: 'full' });
let nv = 0; const R = (nm, f) => { nv++; return line(nm, evalRun(f), ref, { liq: true }); };
R('combo8 + налог 25%', (s) => shadow(POL.full, s, { y, tax: 0.25, key: 'full' }));
R('A лимит 10', (s) => etf(trackCfg(10, sh(s), A), s, { y }));
for (const tlh of [0.05, 0.1, 0.2]) for (const keep of [0, 4]) R(`A + сбор убытка > ${tlh * 100}% (запас ${keep})`, (s) => etf({ ...trackCfg(10, sh(s), A), tlh, tlhKeep: keep }, s, { y }));
R('DCA-10', (s) => etf(dcaCfg(10, [0, 7, 14]), s, { y }));
R('A без продаж (rel 1)', (s) => etf(trackCfg(10, sh(s), { ...A, sellRel: 1.01 }), s, { y }));
console.log('вариантов', nv);
