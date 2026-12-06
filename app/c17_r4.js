/* c17 круг 4: подбор — (а) глубже по силе: x 12,5…20% × k 2/3/4/продать всё (16); (б) фильтр: продажи только при d30 < −x, иначе ×0 / ×0,5 (6). */
const B = require('./c17_lib.js'); B.tee('r4');
const { dm, tuneOnly } = B; let n = 0;
for (const lo of [0.125, 0.15, 0.175, 0.2]) for (const k of [2, 3, 4, 100]) { tuneOnly(`просадка < −${lo * 100}% ×${k === 100 ? 'всё' : k}`, dm({ lo, kLo: k })); n++; }
for (const lo of [0, 0.05, 0.1]) for (const km of [0, 0.5]) { tuneOnly(`фильтр: d30 ≥ −${lo * 100}% → ×${km}`, dm({ lo, kLo: 1, kMid: km })); n++; }
console.log('вариантов:', n);
