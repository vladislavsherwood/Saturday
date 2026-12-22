/* c22 круг 1б: плато «выкупа после страха» по G, d, maxd (f 1) — только подбор. */
const B = require('./c22_lib.js'); B.tee('r1b');
const { F75p } = B; const V = (o) => ({ ...F75p, ...o });
let n = 0;
for (const maxd of [120, 240]) for (const G of [14, 21, 30, 45]) for (const d of [0.1, 0.2, 0.3]) { B.tuneOnly(`bb G${G} d${d} f1 maxd${maxd}`, V({ bb: { G, d, f: 1, maxd } })); n++; }
console.log('вариантов', n);
