/* c14, круг 10: полная проверка точек мира 0 (без базового плеча), выбранных по подбору (круги 1, 9) с условием «точка и оба соседа прошли маржу» (m3, m4);
   E — мир 1, dly +1 (маржа ✔ до +1). node app/c14_r9.js <A..E>; лог scratchpad/c14/r9<часть>.txt */
const Q = require('./c14_lib.js'); const K = require('./c14_chk.js'); const P_ = process.argv[2] || 'A'; Q.tee('r9' + P_);
const { F75p, FAM } = Q; const { inW } = K; Q.setBase(P_ === 'E' ? Q.W1 : F75p);
const fam = (c) => FAM.get(c.r);
const SIG = { rev: (c) => fam(c) === 'rev', dd50: (c) => c.a > 1 && c.X.ind.btcath[c.j] > 50, oi: (c) => fam(c) === 'oi', dly: (c) => fam(c) === 'dly' };
const mk = (nm, k) => (o = {}) => nm === 'wkx' ? { ...F75p, lev: { rate: o.rate || 0.11, kwx: (c) => (inW(c.X, c.i, o.win) ? 1 : k) } }
  : { ...F75p, lev: { rate: o.rate || 0.11, k: (c) => (SIG[nm](c) && !inW(c.X, c.j, o.win) ? k : 1) } };
const nb = (nm, pol) => Q.scr('  сосед ' + nm, pol);
let nv = 0;
const one = (nm, k, ks) => { K.lev(`${nm} ×${k}`, mk(nm, k)); nv++; for (const x of ks) { nb(`${nm} ×${x}`, mk(nm, x)()); nv++; } };
if (P_ === 'A') one('rev', 1.5, [1.25, 1.75]);
if (P_ === 'B') one('dd50', 1.5, [1.25, 1.75]);
if (P_ === 'C') one('wkx', 1.25, [1.5]);
if (P_ === 'D') one('oi', 1.5, [2]);
if (P_ === 'E') { const m = (o = {}) => Q.w1(F75p, { lev: { rate: o.rate || 0.11 }, kx: (c) => (SIG.dly(c) && !inW(c.X, c.j, o.win) ? 2 : 1) }); K.lev('мир 1: dly +1', m); nv++; }
console.log(`вариантов: ${nv}`);
