/* c15 круг 6: лимит 10 — плато вокруг sell 0,03 / rel 0,6: порог продажи (доля счёта) × от позиции × порог покупки (×M). */
const L = require('./c15_lib.js'); L.tee('r6');
const { POL, shadow, etf, evalRun, line, trackCfg } = L;
const y = 0;
const ref = evalRun((s) => shadow(POL.full, s, { y, key: 'full' }));
const sh = (s) => shadow(POL.full, s, { y, key: 'full' });
let nv = 0; const rows = [];
for (const th of [0.25, 0.5, 1]) for (const sell of [0.015, 0.03, 0.045]) for (const sellRel of [0.45, 0.6, 0.8, 1.0]) {
  nv++; const o = { th, sell, sellRel };
  const r = line(`th${th} sell${sell} rel${sellRel}`, evalRun((s) => etf(trackCfg(10, sh(s), o), s, { y })), ref, { quiet: true });
  rows.push([r.h.dLmed + r.h.dLp10, r.s, th, sell, sellRel]);
}
rows.sort((a, b) => b[0] - a[0]); for (const [sc, s] of rows) console.log(sc.toFixed(3), s);
// таблица подбора: th × (sell, rel)
for (const th of [0.25, 0.5, 1]) console.log(`th ${th}: ` + rows.filter((r) => r[2] === th).sort((a, b) => a[3] - b[3] || a[4] - b[4]).map((r) => `${r[3]}/${r[4]}:${r[0].toFixed(2)}`).join(' '));
console.log('вариантов', nv);
