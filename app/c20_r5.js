/* c20 круг 5: окно и вид средней (SMA 20/50/100/200 нед., EMA 50, 50 недельных закрытий, своя монета SMA 50) для четырёх форм — сетка подбора.
   node c20_r5.js kU | fB | kR | kW */
const B = require('./c20_lib.js'); const part = process.argv[2] || 'kU'; B.tee('r5_' + part);
const { bm, tuneOnly } = B; let n = 0;
const F = { kU: { kU: 3 }, fB: { fB: 0.03 }, kR: { kR: 1.5 }, kW: { kW: 2 } }[part];
const S = [['SMA20н', { w: 140 }], ['SMA50н', { w: 350 }], ['SMA100н', { w: 700 }], ['SMA200н', { w: 1400 }], ['EMA50н', { w: 350, ma: 'ema' }], ['нед.закр.50', { w: 350, ma: 'wsma' }], ['монета SMA50н', { w: 350, src: 'coin' }]];
for (const [nm, s] of S) for (const x of nm === 'SMA200н' ? [0, 0.1] : [0.2, 0.3]) { tuneOnly(`${part} ${JSON.stringify(F)} ${nm} < −${100 * x}%`, bm({ ...F, ...s, x }), { w: 40 }); n++; }
console.log('вариантов:', n);
