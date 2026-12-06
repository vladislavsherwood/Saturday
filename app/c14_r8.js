/* c14, круг 9: мир 0 (без базового плеча), сетка у края маржи — только подбор. Лог scratchpad/c14/r8.txt */
const Q = require('./c14_lib.js'); Q.tee('r8');
const { F75p, FAM } = Q; Q.setBase(F75p);
const fam = (c) => FAM.get(c.r);
const SIG = { rev: (c) => fam(c) === 'rev', dd50: (c) => c.a > 1 && c.X.ind.btcath[c.j] > 50, oi: (c) => fam(c) === 'oi', dly: (c) => fam(c) === 'dly', fng: (c) => fam(c) === 'fng' };
const mk = (nm, k) => nm === 'wkx' ? { ...F75p, lev: { rate: 0.11, kwx: () => k } } : { ...F75p, lev: { rate: 0.11, k: (c) => (SIG[nm](c) ? k : 1) } };
const V = [['rev', 1.25], ['rev', 1.75], ['dd50', 1.25], ['dd50', 1.75], ['wkx', 1.25], ['wkx', 1.5], ['wkx', 1.75], ['oi', 1.5], ['oi', 2.5], ['dly', 1.5], ['dly', 3], ['fng', 1.5]];
let nv = 0;
for (const [nm, k] of V) { const pol = mk(nm, k); const t = Q.tuneOnly(`${nm} ×${k}`, pol, { quiet: true }); nv++; const ls = Q.levStats(pol, ['sel']); console.log(t.line + ` | отбор: ликв. ${ls.liq}, мин. запас ${ls.mn.toFixed(2)}`); }
console.log(`вариантов: ${nv}`);
