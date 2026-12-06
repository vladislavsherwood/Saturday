/* c14, круг 8: полная проверка депозитов (мир 0) по критерию журнала — лучшие к U по подбору круга 5 (к A минус у всех), IRR исправлен.
   node app/c14_r7.js <A|B|C>; лог scratchpad/c14/r7<часть>.txt */
const Q = require('./c14_lib.js'); const K = require('./c14_chk.js'); const P_ = process.argv[2] || 'A'; Q.tee('r7' + P_);
const { F75p, FAM } = Q; Q.setBase(F75p); const { inW } = K;
const fam = (c) => FAM.get(c.r);
const SIG = { panU: (c) => fam(c) === 'panU', dd50: (c) => c.a > 1 && c.X.ind.btcath[c.j] > 50 };
const mk = (sig, N, once) => (o = {}) => ({ ...F75p, dep: { mode: 'res', amt: (c) => { if (!sig(c) || inW(c.X, c.j, o.win)) return 0; if (once) { if (c.i - (c.s.last != null ? c.s.last : -1e9) < 60) return 0; c.s.last = c.i; } return N * c.U; } } });
let nv = 0;
if (P_ === 'A') { K.dep('dd50 90 дн взноса раз за эпизод', mk(SIG.dd50, 90, true)); nv++; }
if (P_ === 'B') { K.dep('panU 90 дн взноса раз за эпизод', mk(SIG.panU, 90, true)); nv++; }
if (P_ === 'C') { K.dep('dd50 10 дн взноса каждый день сигнала', mk(SIG.dd50, 10, false), { eps: false }); nv++; }
console.log(`вариантов: ${nv}`);
