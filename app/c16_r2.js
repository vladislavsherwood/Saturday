/* c16 круг 2: «виртуальный взнос из резерва» (обычный день combo8 снова покупает: lin — рукав/N в день, пока есть резерв; exp — резерв/N) поверх «старт f, остальное в резерв».
   Условия c15 (ETF, стейкинг, лимит 10, пороги B). */
const F = require('./c16_lib.js'); const { L } = F; F.tee('r2');
const { trackCfg, pct } = L; const STK = F.STK; let nv = 0;
const LUMP = F.evalF((s) => F.fx(F.lumpCfg(), s, { stk: STK }));
const BT = { th: 0, thw: 0.01, sell: 0.01, sellRel: 0.65, tax: 0 };
const out = [];
for (const f of [0, 0.5, 1]) for (const vu of [null, { mode: 'lin', N: 180 }, { mode: 'lin', N: 365 }, { mode: 'lin', N: 730 }, { mode: 'exp', N: 90 }, { mode: 'exp', N: 365 }, { mode: 'exp', N: 1095 }]) {
  nv++; const nm = `старт ${f * 100}%, резерв, взнос из резерва ${vu ? vu.mode + ' ' + vu.N : '—'}`;
  const E = F.evalF((s) => F.fx(trackCfg(10, F.fixShadow(s, { f, r: 1 - f, vu, stk: STK, key: 'r2' }), BT), s, { stk: STK }));
  out.push([nm, F.lineF('ETF ' + nm, E, LUMP), E]);
}
console.log('\nрейтинг по оценке подбора:');
out.sort((a, b) => b[1].sc - a[1].sc).forEach(([nm, r, E]) => console.log(`${r.sc.toFixed(3).padStart(7)}  ${nm.padEnd(48)} проверка мед ${r.ts.mMed.toFixed(2)} p10 ${r.ts.mP10.toFixed(2)} худш ${r.ts.mMin.toFixed(2)} | все: CAGR мед ${pct(r.a.cMed, 1)}% p10 ${pct(r.a.cP10, 1)}% | в рынке ${pct(r.a.inv, 0)}% | просадка мед ${pct(r.a.ddMed, 0)}% | сделок/мес ${F.tpm(E).toFixed(1)}`));
console.log('вариантов', nv);
