/* c10b круг 7: прогон версий и смесей на синтетических историях (блочный бутстрэп фаз, c10b_boot.js). Аргументы: shard nshards samples lmin lmax tag.
   Пишет scratchpad/c10b/boot_<tag>_<shard>.jsonl: по строке на историю — { seed, names, v: { стратегия: [лог к DCA по монетам (вся синтетика)] }, h2: { … вторая половина } } */
const fs = require('fs');
const B = require('./c10b_lib.js'), { L, P, MX, V, pol, BY } = B; const BT = require('./c10b_boot.js');
const [shard, nsh, NS, lmin, lmax, tag] = [+process.argv[2] || 0, +process.argv[3] || 1, +process.argv[4] || 200, +process.argv[5] || 30, +process.argv[6] || 180, process.argv[7] || 'main'];
const COINS = [...B.G3, 'n100'].flatMap((g) => L.G[g]);
const INDS = BT.needInds(Object.values(V));
const t0 = BY.BTC.t[0], t1 = Math.max(...COINS.map((X) => X.t[X.n - 1]));
const W = pol.wick, polW15 = { ...pol, wick: { ...W, lv: W.lv.map(([k, f]) => [k, f * 1.5]) } };
const ST = {
  c5: { Ss: [V.c5] }, c6: { Ss: [V.c6] }, c7: { Ss: [V.c7] }, c8: { Ss: [V.c8] }, c9o: { Ss: [V.c9o] }, c8w15: { Ss: [V.c8], pol: polW15 },
  m78: { Ss: [V.c7, V.c8] }, m678: { Ss: [V.c6, V.c7, V.c8] }, med678: { Ss: [V.c6, V.c7, V.c8], mx: { mode: 'median' } }, vote678: { Ss: [V.c6, V.c7, V.c8], mx: { mode: 'vote', q: 0.5 } },
  h78: { Ss: [V.c7, V.c8], mx: { mode: 'hedge', eta: 1000, W: 730, src: 'btc' } }, acct678: { Ss: [V.c6, V.c7, V.c8], mx: { mode: 'acct' } },
};
if (process.env.STRAT) for (const k of Object.keys(ST)) if (!process.env.STRAT.split(',').includes(k)) delete ST[k]; // подмножество стратегий: STRAT=c6,c7,c8
const OUT = B.LOG + `boot_${tag}_${shard}.jsonl`; fs.writeFileSync(OUT, '');
for (let s = shard; s < NS; s += nsh) {
  const seed = 1000 + s, pl = BT.plan(seed, t0, t1, t1 - t0 + 1, lmin, lmax);
  const YS = COINS.map((X) => BT.synth(X, pl, INDS)).filter((Y) => Y && Y.n > 400);
  const YB = YS.find((Y) => Y.name === 'BTC');
  const v = {}, h2 = {};
  for (const [nm, st] of Object.entries(ST)) {
    const mx = { mode: 'mean', ...(st.mx || {}) }; if (mx.mode === 'hedge') mx.btc = YB; const pp = st.pol || pol;
    const e = (Y, part) => Math.log1p(Math.min(MX.edgeMix(Y, st.Ss, 0, part, pp, mx).e, MX.edgeMix(Y, st.Ss, 1, part, pp, mx).e) / 100);
    v[nm] = YS.map((Y) => +e(Y, 'full').toFixed(5)); h2[nm] = YS.map((Y) => +e(Y, 'h2').toFixed(5));
  }
  fs.appendFileSync(OUT, JSON.stringify({ seed, blocks: pl.length, names: YS.map((Y) => Y.name), seg: YS.map((Y) => Y.seg), v, h2 }) + '\n');
}
console.log('done', OUT);
