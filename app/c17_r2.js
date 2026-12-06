/* c17 круги 2–3: сетки подбора (только отбор / h1 / пф-h1). Круг 2 — продажи ×k при d30 BTC < −x (15 вариантов); круг 3 — продажи ×k при d30 BTC > +x (перегрев; 12 вариантов). */
const B = require('./c17_lib.js'); const arg = process.argv[2] || 'r2'; B.tee(arg);
const { dm, tuneOnly } = B; let n = 0;
if (arg === 'r2') for (const lo of [0.05, 0.1, 0.15, 0.2, 0.25]) for (const k of [1.25, 1.5, 2]) { tuneOnly(`просадка < −${lo * 100}% ×${k}`, dm({ lo, kLo: k })); n++; }
if (arg === 'r3') for (const hi of [0.05, 0.1, 0.15, 0.2]) for (const k of [0.5, 0.75, 1.5]) { tuneOnly(`перегрев > +${hi * 100}% ×${k}`, dm({ hi, kHi: k })); n++; }
console.log('вариантов:', n);
