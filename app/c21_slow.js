/* c21: 1/3 сразу, остаток — не резерв, а «взносы» стратегии из очереди за N дней (стратегия покупает взнос в свои дни покупок, а не весь резерв сразу). */
const F = require('./c16_lib.js'), { L } = F, { trackCfg, XS, TEND, T, STARTS, q, ADDY } = L, STK = F.STK, fs = require('fs');
const C = { th: 0, thw: 0.02, sell: 0.01, sellRel: 0.65, tax: 0 };
const fng = {}; for (const x of JSON.parse(fs.readFileSync('/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/fng/fng.json')).data) fng[Math.floor(x.timestamp / 86400)] = +x.value;
const run = (o) => (s) => F.fx(trackCfg(10, F.fixShadow(s, { stk: STK, key: 'slow', ...o }), C), s, { stk: STK });
const V = [['всё сразу + стратегия', { f: 1, r: 0 }], ['1/3 + резерв (тратит как хочет)', { f: 1 / 3, r: 2 / 3 }]];
for (const N of [30, 60, 90, 180]) V.push([`1/3 + остаток взносами за ${N} дн`, { f: 1 / 3, r: 0, N }]);
for (const N of [60, 90]) V.push([`1/3 + половина резерв, половина взносами ${N} дн`, { f: 1 / 3, r: 1 / 3, N }]);
const bt = XS[0].t; const ep = []; for (const t of Object.keys(fng).map(Number).sort((a, b) => a - b)) if (fng[t] < 10 && (!ep.length || t - ep[ep.length - 1] > 30)) ep.push(t);
const E10 = ep.map((t) => t + 1).filter((t) => t >= T('2018-02-01') && ADDY(t, 1) <= TEND), ALL = STARTS.filter((t) => ADDY(t, 1) <= TEND);
for (const [nm, S] of [['страх<10', E10], ['все месяцы', ALL]]) {
  console.log(`\n== ${nm}: ${S.length} ==`); const base = {};
  for (const [vn, o] of V) { const r = S.map((s) => { const x = F.resF(run(o)(s), ADDY(s, 1)); return x; }); if (!Object.keys(base).length) S.forEach((s, i) => base[s] = r[i].mult);
    const rel = r.map((x, i) => x.mult / base[S[i]]);
    console.log(`${vn.padEnd(46)} 1 год мед ×${q(r.map((x) => x.mult), .5).toFixed(2)} худш ×${Math.min(...r.map((x) => x.mult)).toFixed(2)} просадка мед ${(q(r.map((x) => x.mdd), .5) * 100).toFixed(0)}% | к «всё сразу» мед ${((q(rel, .5) - 1) * 100).toFixed(1)}% лучше ${rel.filter((x) => x > 1.0001).length}/${rel.length}`); }
}
