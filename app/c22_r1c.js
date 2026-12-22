/* c22 круг 1в: полная строка точки bb G14 d0.2 f1 maxd120 (записана до расчёта) и соседей G7 / G21, d 0.1 / 0.3. */
const B = require('./c22_lib.js'); B.tee('r1c');
const { F75p } = B; const V = (o) => ({ ...F75p, ...o });
for (const [G, d] of [[14, 0.2], [7, 0.2], [21, 0.2], [14, 0.1], [14, 0.3]]) B.scr(`bb G${G} d${d}`, V({ bb: { G, d, f: 1, maxd: 120 } }), { w: 16 });
console.log(B.mineTxt(B.mine(V({ bb: { G: 14, d: 0.2, f: 1, maxd: 120 } }))));
