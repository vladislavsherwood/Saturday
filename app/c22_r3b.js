/* c22 круг 3б: полная строка «выкуп после страха только у крупных» (точка G14 d0.2, записана до расчёта) и соседи G7 / G21 / d0.1 / d0.3. */
const B = require('./c22_lib.js'); B.tee('r3b');
const { F75p } = B; const V = (o) => ({ ...F75p, ...o }); const big = (X, j) => X.ind.isbig[j] > 0.5;
for (const [G, d] of [[14, 0.2], [7, 0.2], [21, 0.2], [14, 0.1], [14, 0.3]]) B.scr(`bb крупные G${G} d${d}`, V({ bb: { G, d, f: 1, maxd: 120, cond: big } }), { w: 22 });
console.log(B.mineTxt(B.mine(V({ bb: { G: 14, d: 0.2, f: 1, maxd: 120, cond: big } }))));
