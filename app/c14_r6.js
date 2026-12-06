/* c14, круг 7: полная проверка точек мира 1 (поверх ×1,45), выбранных по подбору (круг 6) с условием «точка и оба соседа прошли маржу».
   node app/c14_r6.js <A|B|C|D|E>; лог scratchpad/c14/r6<часть>.txt. Ставка 15% и окна без эпизода — для всего плеча (и базового), т. е. оценка осторожная. */
const Q = require('./c14_lib.js'); const K = require('./c14_chk.js'); const P_ = process.argv[2] || 'A'; Q.tee('r6' + P_);
const { F75p, FAM } = Q; Q.setBase(Q.W1); const { inW } = K;
const fam = (c) => FAM.get(c.r);
const S = { rev: (c) => fam(c) === 'rev', dd50: (c) => c.a > 1 && c.X.ind.btcath[c.j] > 50 };
const mk = (sig, add, wkx) => (o = {}) => Q.w1(F75p, { lev: { rate: o.rate || 0.11, ...(wkx ? { kwx: (c) => (inW(c.X, c.i, o.win) ? 1 : 1 + wkx) } : {}) },
  kx: sig ? (c) => (sig(c) && !inW(c.X, c.j, o.win) ? 1 + add : 1) : undefined });
const nb = (nm, pol) => Q.scr('  сосед ' + nm, pol);
let nv = 0;
if (P_ === 'A') { K.lev('rev +0.25', mk(S.rev, 0.25)); nv++; nb('rev +0.15', mk(S.rev, 0.15)()); nb('rev +0.35', mk(S.rev, 0.35)()); nv += 2; }
if (P_ === 'B') { K.lev('dd50 +0.25', mk(S.dd50, 0.25)); nv++; nb('dd50 +0.15', mk(S.dd50, 0.15)()); nb('dd50 +0.35', mk(S.dd50, 0.35)()); nv += 2; }
if (P_ === 'C') { K.lev('wkx +0.25', mk(null, 0, 0.25)); nv++; }
if (P_ === 'D') { K.lev('wkx +0.5', mk(null, 0, 0.5)); nv++; nb('wkx +0.75', mk(null, 0, 0.75)()); nv++; }
if (P_ === 'E') { K.lev('rev +0.25 & wkx +0.5', mk(S.rev, 0.25, 0.5)); nv++; K.lev('rev +0.25 & wkx +0.25', mk(S.rev, 0.25, 0.25), { eps: false }); nv++; }
console.log(`вариантов: ${nv}`);
