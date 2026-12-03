/* c11: кандидат против combo8 на синтетических историях (блочный бутстрэп фаз, c10b_boot.js; те же seed 1000…, блоки 30…180 дн).
   Аргументы: shard nshards samples tag. Пишет scratchpad/c11/boot_<tag>_<shard>.jsonl: { seed, names, seg, v: { стратегия: [лог к DCA] }, h2 } (худший сдвиг 0/1). */
const fs = require('fs');
const B = require('./c11_lib.js'); const BT = require('./c10b_boot.js');
const [shard, nsh, NS, tag] = [+process.argv[2] || 0, +process.argv[3] || 1, +process.argv[4] || 200, process.argv[5] || 'main'];
const CAND = require('./c11_cands.js');
const COINS = ['sel', 'ex', 'rnd', 'n100'].flatMap((g) => B.L.G[g]);
const INDS = [...new Set(COINS.flatMap((X) => Object.keys(X.ind)))];
const BTC = B.C.BY.BTC, t0 = BTC.t[0], t1 = Math.max(...COINS.map((X) => X.t[X.n - 1]));
const ST = { c8: B.POLU, ...CAND.pick(process.env.STRAT) };
const OUT = B.LOG + `boot_${tag}_${shard}.jsonl`; fs.writeFileSync(OUT, '');
for (let s = shard; s < NS; s += nsh) {
  const seed = 1000 + s, pl = BT.plan(seed, t0, t1, t1 - t0 + 1, 30, 180);
  const YS = COINS.map((X) => BT.synth(X, pl, INDS)).filter((Y) => Y && Y.n > 400);
  const v = {}, h2 = {};
  for (const [nm, pol] of Object.entries(ST)) { const e = (Y, part) => B.L1(B.EW(Y, pol, B.C.mini, part)); v[nm] = YS.map((Y) => +e(Y, 'full').toFixed(5)); h2[nm] = YS.map((Y) => +e(Y, 'h2').toFixed(5)); }
  fs.appendFileSync(OUT, JSON.stringify({ seed, blocks: pl.length, names: YS.map((Y) => Y.name), seg: YS.map((Y) => Y.seg), v, h2 }) + '\n');
}
console.log('done', OUT);
