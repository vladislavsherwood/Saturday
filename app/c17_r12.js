/* c17 круг 12: плато фильтра мелких продаж (сброс при покупке) — th 20…55% (подбор). 6 вариантов. */
const B = require('./c17_lib.js'); B.tee('r12');
const { tuneOnly, F75p } = B; let n = 0;
for (const th of [0.2, 0.35, 0.4, 0.5, 0.55, 0.7]) { tuneOnly(`sf ≥ ${th * 100}% сброс buy`, { ...F75p, sf: { th, reset: 'buy' } }); n++; }
console.log('вариантов:', n);
