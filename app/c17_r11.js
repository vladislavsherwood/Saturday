/* c17 круг 11: фильтр мелких продаж c15 на основной стратегии (pol.sf): доли продаж правил копятся (1 − Π(1 + a)) и исполняются разом, когда накоплено ≥ th позиции;
   reset 'buy' — покупка правила из резерва (a > 1) обнуляет накопленное; 'none' — нет; days — накопленное сгорает через N дн без продаж. Только подбор. 14 вариантов. */
const B = require('./c17_lib.js'); B.tee('r11');
const { tuneOnly, F75p } = B; let n = 0;
for (const th of [0.3, 0.45, 0.6, 0.65, 0.75, 0.9]) for (const reset of ['buy', 'none']) { tuneOnly(`sf ≥ ${th * 100}% сброс ${reset}`, { ...F75p, sf: { th, reset } }); n++; }
for (const days of [10, 30]) { tuneOnly(`sf ≥ 65% сброс buy, сгорает ${days} дн`, { ...F75p, sf: { th: 0.65, reset: 'buy', days } }); n++; }
console.log('вариантов:', n);
