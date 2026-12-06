/* c20 круг 4: ниже 50-нед. средней — меньше продаж страха (kS) / вместо продажи покупка взноса (sDca) / + взнос ×2 — сетка подбора. */
const B = require('./c20_lib.js'); const part = process.argv[2] || 'a'; B.tee('r4' + part);
const { bm, tuneOnly } = B; let n = 0;
const xs = part === 'a' ? [0.2, 0.3] : [0.4, 0.1];
for (const x of xs) {
  tuneOnly(`страх ×0,5, d50 < −${100 * x}%`, bm({ x, kS: 0.5 })); n++;
  tuneOnly(`страх ×0 (взнос в резерв), d50 < −${100 * x}%`, bm({ x, kS: 0 })); n++;
  tuneOnly(`страх ×0 + взнос в покупку, d50 < −${100 * x}%`, bm({ x, kS: 0, sDca: 1 })); n++;
  tuneOnly(`страх ×0 + взнос ×2, d50 < −${100 * x}%`, bm({ x, kS: 0, sDca: 1, kU: 2 })); n++;
}
console.log('вариантов:', n);
