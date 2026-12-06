/* c15 круг 13 (без налога, СТЕЙКИНГ): ETH 2,5%, SOL 6% чистыми, TER стейкинг-ETF 0,25%; тень — combo8, у которой монеты стейкаются, резерв нет.
   Переподбор порогов (подбор — старты 2018–2021 до 2022-12-31; эталон для подбора — combo8 со стейкингом монет). */
const L = require('./c15_lib.js'); L.tee('r13');
const { POL, shadow, etf, evalRun, line, trackCfg } = L;
const STK = [0, 0.025, 0.06];
let nv = 0;
for (const y of [0, 0.04]) {
  const refS = evalRun((s) => shadow(POL.full, s, { y, stk: STK, key: 'full' }));
  const shS = (s) => shadow(POL.full, s, { y, stk: STK, key: 'full' });
  const rows = [];
  for (const th of [0.1, 0.25, 0.5]) for (const sell of [0.005, 0.01, 0.02]) for (const rel of [0.55, 0.6, 0.65, 0.7, 0.8]) {
    nv++; const r = line(`th${th} sell${sell} rel${rel}`, evalRun((s) => etf(trackCfg(10, shS(s), { th, sell, sellRel: rel, tax: 0 }), s, { y, stk: STK })), refS, { quiet: true });
    rows.push({ th, sell, rel, sc: r.h.dLmed + r.h.dLp10, te: r.ts.dImed, s: r.s });
  }
  console.log(`=== кэш ${y * 100}% — к combo8 со стейкингом монет ===`);
  for (const r of [...rows].sort((a, b) => b.sc - a.sc).slice(0, 8)) console.log(r.sc.toFixed(3), r.s);
  for (const th of [0.1, 0.25, 0.5]) for (const sell of [0.005, 0.01, 0.02]) console.log(`th ${th} sell ${sell}: подбор ` + rows.filter((r) => r.th === th && r.sell === sell).map((r) => `${r.rel}:${r.sc.toFixed(3)}`).join(' ') + ' | проверка ' + rows.filter((r) => r.th === th && r.sell === sell).map((r) => (r.te * 100).toFixed(1)).join(' '));
}
console.log('вариантов', nv);
