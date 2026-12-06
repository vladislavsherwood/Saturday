/* c16 круг 3: пороги ETF-слежения для фиксированной суммы (тень: старт f, остальное в резерв), лимит 10.
   Сетка: покупка при разрыве > thw счёта (0,25/0,5/1/2/4%) × продажа: разрыв > sell счёта (0,5/1/2%) и > sellRel позиции (0,45/0,55/0,65/0,75/0,85); f = 1 и 0,5. */
const F = require('./c16_lib.js'); const { L } = F; F.tee('r3');
const { trackCfg, pct } = L; const STK = F.STK; let nv = 0;
const LUMP = F.evalF((s) => F.fx(F.lumpCfg(), s, { stk: STK }));
const THW = [0.0025, 0.005, 0.01, 0.02, 0.04], SELL = [0.005, 0.01, 0.02], REL = [0.45, 0.55, 0.65, 0.75, 0.85];
for (const f of [1, 0.5]) {
  const G = {};
  for (const thw of THW) for (const sell of SELL) for (const rel of REL) {
    nv++; const E = F.evalF((s) => F.fx(trackCfg(10, F.fixShadow(s, { f, r: 1 - f, stk: STK, key: 'r3' }), { th: 0, thw, sell, sellRel: rel, tax: 0 }), s, { stk: STK }));
    const r = F.lineF('', E, LUMP, { quiet: true }); G[`${thw}|${sell}|${rel}`] = { sc: r.sc, ts: r.ts.mMed, tp: r.ts.mP10, c: r.a.cMed, tpm: F.tpm(E) };
  }
  console.log(`\n=== f = ${f * 100}%: оценка подбора (мед + p10 лога на 31.12.22) | проверка мед; строки — продажа (счёт × позиция), столбцы — порог покупки ===`);
  console.log('продажа \\ покупка'.padEnd(20) + THW.map((x) => (pct(x, 2) + '%').padStart(18)).join(''));
  for (const sell of SELL) for (const rel of REL) console.log(`${pct(sell, 1)}% × ${pct(rel, 0)}%`.padEnd(20) + THW.map((thw) => { const g = G[`${thw}|${sell}|${rel}`]; return `${g.sc.toFixed(2)} | ${g.ts.toFixed(2)} (${g.tpm.toFixed(1)})`.padStart(18); }).join(''));
  const best = Object.entries(G).sort((a, b) => b[1].sc - a[1].sc).slice(0, 8);
  console.log('лучшие по подбору:', best.map(([k, g]) => `${k}: ${g.sc.toFixed(3)} / пров ${g.ts.toFixed(2)} p10 ${g.tp.toFixed(2)} CAGR ${pct(g.c, 1)}%`).join('; '));
}
console.log('вариантов', nv);
