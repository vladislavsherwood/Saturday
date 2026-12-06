/* c14, круг 5: мир 1, семьи, прошедшие маржу-стресс (круг 3–4), на сетке рядом с краем маржи — только подбор (отбор + h1 стенда + h1 портфеля). Гашение — продажами (как в схеме).
   Лог scratchpad/c14/r5.txt */
const Q = require('./c14_lib.js'); Q.tee('r5');
const { F75p, FAM } = Q; Q.setBase(Q.W1);
const fam = (c) => FAM.get(c.r);
const kx = (sig, add) => Q.w1(F75p, { kx: (c) => (sig(c) ? 1 + add : 1) });
const S = { rev: (c) => fam(c) === 'rev', dd50: (c) => c.a > 1 && c.X.ind.btcath[c.j] > 50, dd70: (c) => c.a > 1 && c.X.ind.btcath[c.j] > 70, dly: (c) => fam(c) === 'dly', oi: (c) => fam(c) === 'oi', panC: (c) => fam(c) === 'panC' };
const V = [['rev', 0.15], ['rev', 0.25], ['rev', 0.35], ['dd50', 0.15], ['dd50', 0.25], ['dd50', 0.35], ['dd70', 0.25], ['dly', 0.5], ['dly', 1], ['oi', 0.25], ['panC', 0.25]];
let nv = 0;
for (const [f, a] of V) { const pol = kx(S[f], a); const t = Q.tuneOnly(`${f} +${a}`, pol, { quiet: true }); nv++; const ls = Q.levStats(pol, ['sel']); console.log(t.line + ` | отбор: ликв. ${ls.liq}, мин. запас ${ls.mn.toFixed(2)}`); }
for (const a of [0.25, 0.5, 0.75]) { const pol = Q.w1(F75p, { lev: { kwx: () => 1 + a } }); const t = Q.tuneOnly(`wkx +${a}`, pol, { quiet: true }); nv++; console.log(t.line); }
{ const pol = Q.w1(F75p, { lev: { kw: () => 1.25 } }); const t = Q.tuneOnly('wk +0.25', pol, { quiet: true }); nv++; console.log(t.line); }
console.log(`вариантов: ${nv}`);
