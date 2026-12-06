/* c15 круг 11: БЕЗ НАЛОГА (уточнение владельца: налог 25% на ETF его не касается) — переподбор порогов при лимите 10.
   Подбор — старты 2018–2021, итог 2022-12-31 (Δлог мед + p10 к полной combo8); проверка — старты 2022–2025. */
const L = require('./c15_lib.js'); L.tee('r11');
const { POL, shadow, etf, evalRun, line, trackCfg } = L;
const y = 0;
const ref = evalRun((s) => shadow(POL.full, s, { y, key: 'full' }));
const sh = (s) => shadow(POL.full, s, { y, key: 'full' });
let nv = 0; const rows = [];
for (const th of [0.1, 0.25, 0.5, 1]) for (const sell of [0, 0.01, 0.03, 0.06]) for (const sellRel of [0, 0.15, 0.3, 0.6, 0.8]) {
  nv++; const o = { th, sell, sellRel, tax: 0 };
  const r = line(`th${th} sell${sell} rel${sellRel}`, evalRun((s) => etf(trackCfg(10, sh(s), o), s, { y })), ref, { quiet: true });
  rows.push({ sc: r.h.dLmed + r.h.dLp10, s: r.s, th, sell, sellRel, test: r.ts.dImed });
}
const srt = [...rows].sort((a, b) => b.sc - a.sc); for (const r of srt.slice(0, 25)) console.log(r.sc.toFixed(3), r.s);
for (const th of [0.1, 0.25, 0.5, 1]) { console.log(`— th ${th}: строки sell, столбцы rel 0/0.15/0.3/0.6/0.8 (подбор) —`);
  for (const sell of [0, 0.01, 0.03, 0.06]) console.log(`  sell ${sell}: ` + rows.filter((r) => r.th === th && r.sell === sell).map((r) => r.sc.toFixed(3)).join('  ')); }
console.log('вариантов', nv);
