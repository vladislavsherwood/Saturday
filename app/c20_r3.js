/* c20 круг 3: доля покупок правил ×k (kR) и лесенок ×k (kW) при d BTC к SMA 50 нед. < −x — сетка подбора. Части: node c20_r3.js a | b */
const B = require('./c20_lib.js'); const part = process.argv[2] || 'a'; B.tee('r3' + part);
const { bm, tuneOnly } = B; let n = 0;
const xs = [0.1, 0.2, 0.3, 0.4];
if (part === 'a') {
  for (const kR of [1.5, 2, 3]) for (const x of xs) { tuneOnly(`kR ×${kR} все покупки правил, d50 < −${100 * x}%`, bm({ x, kR })); n++; }
  for (const x of [0, 0.5]) { tuneOnly(`kR ×2 все покупки правил, d50 < −${100 * x}%`, bm({ x, kR: 2 })); n++; }
} else {
  for (const fam of ['fng', 'pan']) for (const x of xs) { tuneOnly(`kR ×2 только ${fam}, d50 < −${100 * x}%`, bm({ x, kR: 2, fam: [fam] })); n++; }
  for (const kW of [1.5, 2]) for (const x of xs) { tuneOnly(`kW лесенки ×${kW}, d50 < −${100 * x}%`, bm({ x, kW })); n++; }
}
console.log('вариантов:', n);
