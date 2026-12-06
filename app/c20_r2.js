/* c20 круг 2: базовая покупка ×k при d BTC к SMA 50 нед. < −x — сетка подбора (только отбор / h1 / пф-h1).
   kU — взнос × k (лишнее (k − 1) взноса — из резерва), fB — в дни без покупки правила ещё доля fB резерва. */
const B = require('./c20_lib.js'); B.tee(process.argv[2] || 'r2');
const { bm, tuneOnly } = B; let n = 0;
const xs = [0, 0.1, 0.2, 0.3, 0.4];
for (const kU of [1.5, 2, 3, 5]) for (const x of xs) { tuneOnly(`kU ×${kU} при d50 < −${100 * x}%`, bm({ x, kU })); n++; }
for (const fB of [0.01, 0.03, 0.1]) for (const x of xs) { tuneOnly(`fB ${100 * fB}% резерва при d50 < −${100 * x}%`, bm({ x, fB })); n++; }
console.log('вариантов:', n);
