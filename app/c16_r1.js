/* c16 круг 1: семьи денежной механики в условиях c15 (ETF, стейкинг, TER 0,25%, дни торгов США, лимит 10, пороги B: покупка > 1% счёта, продажа > 1% счёта и > 65% позиции).
   Рядом — та же тень как крипто-счёт (точно, календарные дни, без лимита) — сколько теряет ETF-исполнение. */
const F = require('./c16_lib.js'); const { L } = F; F.tee('r1');
const { trackCfg } = L; const STK = F.STK; let nv = 0;
const LUMP = F.evalF((s) => F.fx(F.lumpCfg(), s, { stk: STK }));
const BT = { th: 0, thw: 0.01, sell: 0.01, sellRel: 0.65, tax: 0 };
const etfRun = (shF) => (s) => F.fx(trackCfg(10, shF(s), BT), s, { stk: STK });
const rows = [];
const add = (nm, shF, cr) => rows.push([nm, shF, cr]);
for (const f of [0, 0.25, 0.5, 0.75]) for (const m of ['Q180', 'Q365', 'Q730', 'R']) {
  const o = m === 'R' ? { f, r: 1 - f } : { f, N: +m.slice(1) };
  add(`фикс: старт ${f * 100}%, остальное ${m === 'R' ? 'в резерв' : 'взнос из кэша ' + m.slice(1) + ' дн'}`, o, true);
}
add('фикс: всё в рынок в день старта (f 100%)', { f: 1 }, true);
for (const f of [0.5, 1]) for (const recN of [90, 365]) add(`фикс: старт ${f * 100}%${f < 1 ? ' + взнос 365' : ''}, выручка — в очередь на ${recN} дн`, { f, N: 365, rec: 'queue', recN }, false);
const dT = [['тень со взносами с t0, рукава', { warm: 0, mode: 'sleeve' }], ['тень со взносами с t0, доли счёта', { warm: 0, mode: 'port' }], ['тень зрелая, рукава', { warm: Infinity, mode: 'sleeve' }]];
const out = [];
for (const [nm, o, cr] of rows) {
  nv++; const E = F.evalF(etfRun((s) => F.fixShadow(s, { ...o, stk: STK, key: 'r1' }))); const r = F.lineF('ETF ' + nm, E, LUMP); out.push([nm, r]);
  if (cr) { nv++; F.lineF('   крипта (тень точно)', F.evalF((s) => F.asAcc(F.fixShadow(s, { ...o, key: 'r1c' }))), LUMP); }
}
for (const [nm, o] of dT) { nv++; const E = F.evalF(etfRun((s) => F.dcaTarget(s, { ...o, stk: STK }))); const r = F.lineF('ETF ' + nm, E, LUMP); out.push([nm, r]); }
console.log('\nрейтинг по оценке подбора (лог итога на 31.12.2022: медиана + p10):');
out.sort((a, b) => b[1].sc - a[1].sc).forEach(([nm, r]) => console.log(`${r.sc.toFixed(3).padStart(7)}  ${nm.padEnd(52)} проверка мед ${r.ts.mMed.toFixed(2)} p10 ${r.ts.mP10.toFixed(2)} худш ${r.ts.mMin.toFixed(2)} | все: CAGR мед ${L.pct(r.a.cMed, 1)}% p10 ${L.pct(r.a.cP10, 1)}% просадка мед ${L.pct(r.a.ddMed, 0)}%`));
console.log('вариантов', nv);
