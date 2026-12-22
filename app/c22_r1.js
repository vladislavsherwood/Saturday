/* c22 круг 1: «выкуп после страха» (pol.bb) и «потолок продаж эпизода страха» (pol.fcap) — сетка, только подбор. */
const B = require('./c22_lib.js'); B.tee('r1');
const { F75p } = B; const V = (o) => ({ ...F75p, ...o });
let n = 0;
for (const G of [3, 7, 14]) for (const d of [0, 0.1, 0.2]) for (const f of [0.5, 1]) { B.tuneOnly(`bb G${G} d${d} f${f}`, V({ bb: { G, d, f, maxd: 120 } })); n++; }
for (const cap of [0.4, 0.6, 0.8]) { B.tuneOnly(`fcap ${cap} G10`, V({ fcap: { cap, G: 10 } })); n++; }
console.log('вариантов', n);
