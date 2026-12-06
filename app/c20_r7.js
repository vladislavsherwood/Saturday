/* c20 круг 7: плато сочетания «взнос × kU + покупки правил × kR» ниже SMA 50 нед. — подбор. node c20_r7.js a | b | c */
const B = require('./c20_lib.js'); const part = process.argv[2] || 'a'; B.tee('r7' + part);
const { bm, tuneOnly } = B; let n = 0;
const V = [];
if (part === 'a') for (const kU of [2, 3]) for (const kR of [1.25, 1.5, 2]) V.push([`kU ×${kU} + kR ×${kR}, SMA50н −20%`, { x: 0.2, kU, kR }]);
if (part === 'b') { for (const kR of [1.25, 1.5, 2]) V.push([`kU ×5 + kR ×${kR}, SMA50н −20%`, { x: 0.2, kU: 5, kR }]); for (const x of [0.1, 0.3, 0.4]) V.push([`kU ×3 + kR ×1.5, SMA50н −${100 * x}%`, { x, kU: 3, kR: 1.5 }]); }
if (part === 'c') { V.push(['kU ×3 + kR ×1.5, SMA20н −20%', { x: 0.2, kU: 3, kR: 1.5, w: 140 }], ['kU ×3 + kR ×1.5, SMA100н −20%', { x: 0.2, kU: 3, kR: 1.5, w: 700 }], ['kU ×3 + kR ×1.5, EMA50н −20%', { x: 0.2, kU: 3, kR: 1.5, ma: 'ema' }],
  ['kU ×4, SMA50н −20%', { x: 0.2, kU: 4 }], ['kU ×3 все дни покупки, −20%', { x: 0.2, kU: 3, uAll: 1 }], ['kU ×3 SMA200н −0% + SMA50н? (200н < 0)', { x: 0, kU: 3, w: 1400, kR: 1.5 }]); }
for (const [nm, o] of V) { tuneOnly(nm, bm(o)); n++; }
console.log('вариантов:', n);
