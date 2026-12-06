/* c14, круг 1: разведка плеча по семьям сигналов, мир 0 (без базового плеча), только подбор (отбор + h1 стенда + h1 портфеля).
   Форма «доля ×k»: покупка правила × k, заём (k − 1) × покупка, гасится продажами правил (доля долга = доля продажи), ставка 11%, изолированная ликвидация по монете.
   node app/c14_r1.js [мир 0|1]; лог scratchpad/c14/r1.txt (r2.txt — мир 1) */
const Q = require('./c14_lib.js'); const W = +(process.argv[2] || 0); Q.tee(W ? 'r2' : 'r1');
const { F75p, FAM, isU } = Q;
const base = W ? Q.W1 : F75p; Q.setBase(base);
const fam = (ctx) => FAM.get(ctx.r);
const SIG = {
  fng: (c) => fam(c) === 'fng', dly: (c) => fam(c) === 'dly', oi: (c) => fam(c) === 'oi', panC: (c) => fam(c) === 'panC', panU: (c) => fam(c) === 'panU',
  pan: (c) => fam(c) === 'panC' || fam(c) === 'panU', rev: (c) => fam(c) === 'rev', b60: (c) => fam(c) === 'b60',
  'У': (c) => c.a > 1 && isU(c.X, c.j), dd50: (c) => c.a > 1 && c.X.ind.btcath[c.j] > 50, dd70: (c) => c.a > 1 && c.X.ind.btcath[c.j] > 70,
};
const mk = (nm, k) => {
  if (nm === 'rel') return W ? Q.w1(F75p, { lev: { krel: () => k } }) : { ...F75p, lev: { rate: 0.11, krel: () => k } };
  if (nm === 'wk') return W ? Q.w1(F75p, { lev: { kw: () => k } }) : { ...F75p, lev: { rate: 0.11, kw: () => k } };
  if (nm === 'wkx') return W ? Q.w1(F75p, { lev: { kwx: () => k } }) : { ...F75p, lev: { rate: 0.11, kwx: () => k } };
  const s = SIG[nm];
  if (W) return Q.w1(F75p, { extraK: (c, k0) => (s(c) ? Math.max(k0, k0 === 1 ? k : k0 + (k - 1)) : k0) }); // мир 1: семья без плеча → k; с плечом → k0 + (k − 1)
  return { ...F75p, lev: { rate: 0.11, k: (c) => (s(c) ? k : 1) } };
};
let nv = 0;
console.log(`мир ${W}: основа ${W ? 'W1 (scheme6 на JS)' : 'F75p'}; к основе`);
for (const nm of [...Object.keys(SIG), 'rel', 'wk', 'wkx']) for (const k of [1.5, 2]) {
  const pol = mk(nm, k); const t = Q.tuneOnly(`${nm} ${W ? '+' + (k - 1) : '×' + k}`, pol, { quiet: true }); nv++;
  const ls = Q.levStats(pol, ['sel']); console.log(t.line + ` | отбор: ${ls.txt}`);
}
console.log(`вариантов: ${nv}`);
