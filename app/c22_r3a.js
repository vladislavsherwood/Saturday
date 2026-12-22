/* c22 круг 3а: выкуп после страха по сегментам — только отбор (сегменты отбора: крупные 9, альты, мемы) и h1 стенда. */
const B = require('./c22_lib.js'); B.tee('r3a');
const { F75p, P, L1, sg } = B; const V = (o) => ({ ...F75p, ...o });
const segs = ['big', 'alt', 'meme'];
function row(nm, pol) { const r = B.stand(nm, pol), { BS } = P.baseline(); console.log(nm.padEnd(30), segs.map((s) => r.RS.sel[s] ? `${s} ${sg(L1(r.RS.sel[s].med) - L1(BS.sel[s].med))} (n${r.RS.sel[s].n})` : s + ' —').join(' '), '| h1', sg(r.hv.h1)); }
for (const [G, d] of [[7, 0.2], [14, 0.2], [14, 0.1], [21, 0.2]]) row(`bb G${G} d${d}`, V({ bb: { G, d, f: 1, maxd: 120 } }));
const big = (X, j) => X.ind.isbig[j] > 0.5;
for (const [G, d] of [[7, 0.2], [14, 0.2], [14, 0.1], [21, 0.2], [7, 0.1], [7, 0.3], [14, 0.3]]) B.tuneOnly(`bb крупные G${G} d${d}`, V({ bb: { G, d, f: 1, maxd: 120, cond: big } }));
