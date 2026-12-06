/* c14, круг 11: мир 0 — dd50 ×1,25 (выбрана ПОСЛЕ проверки ×1,5, которая не прошла строгую на 1 монету; помечено как менее надёжная точка) и сочетание с wkx ×1,25;
   F — справка: займы и ликвидации самой схемы мира 1 (W1). node app/c14_r10.js <A|B|F>; лог scratchpad/c14/r10<часть>.txt */
const Q = require('./c14_lib.js'); const K = require('./c14_chk.js'); const P_ = process.argv[2] || 'A'; Q.tee('r10' + P_);
const { F75p } = Q; const { inW } = K; Q.setBase(F75p);
const dd = (c) => c.a > 1 && c.X.ind.btcath[c.j] > 50;
const mk = (kd, kw) => (o = {}) => ({ ...F75p, lev: { rate: o.rate || 0.11, k: (c) => (kd > 1 && dd(c) && !inW(c.X, c.j, o.win) ? kd : 1), ...(kw ? { kwx: (c) => (inW(c.X, c.i, o.win) ? 1 : kw) } : {}) } });
let nv = 0;
if (P_ === 'A') { K.lev('dd50 ×1.25', mk(1.25)); nv++; }
if (P_ === 'B') { K.lev('dd50 ×1.25 & wkx ×1.25', mk(1.25, 1.25)); nv++; }
if (P_ === 'F') { Q.setBase(Q.W1); console.log('W1 (схема мира 1): ' + Q.levStats(Q.W1).txt); const s0 = Q.levStats({ ...F75p, lev: { rate: 0.11, kwx: () => 1.25 } }); console.log('мир 0 wkx ×1,25: ' + s0.txt); }
console.log(`вариантов: ${nv}`);
