/* c17 круг 5: окно 20/30/50, SMA/EMA, по BTC и по самой монете (k = 2; порог — сетка). Только подбор. Аргумент: btc | coin. */
const B = require('./c17_lib.js'); const src = process.argv[2] || 'btc'; B.tee('r5_' + src);
const { dm, tuneOnly } = B; let n = 0;
const LO = src === 'btc' ? [0.125, 0.15, 0.175, 0.2] : [0.15, 0.2, 0.25, 0.3, 0.4];
for (const w of [20, 30, 50]) for (const ma of ['sma', 'ema']) for (const lo of LO) { if (src === 'btc' && w === 30 && ma === 'sma') continue; tuneOnly(`${src} ${ma.toUpperCase()}${w} < −${lo * 100}% ×2`, dm({ src, w, ma, lo, kLo: 2 })); n++; }
console.log('вариантов:', n);
