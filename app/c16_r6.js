/* c16 круг 6: как выглядит правило C в сделках — размеры покупок/продаж в долях капитала, частота, пример журнала сделок (старт 2025-01-01), состояние на конец ряда. */
const F = require('./c16_lib.js'); const { L } = F; F.tee('r6');
const { trackCfg, pct, q, T, TEND, STARTS, day } = L; const STK = F.STK; let nv = 0;
const C = { th: 0, thw: 0.02, sell: 0.01, sellRel: 0.65, tax: 0 };
const buys = [], sells = [], perMonth = [], sellPos = [], fullM = [];
for (const t0 of STARTS) {
  nv++; const log = [], sh = F.fixShadow(t0, { f: 1, r: 0, stk: STK, key: 'r6' }); const r = F.fx(trackCfg(10, sh, C), t0, { stk: STK, log });
  const W = (ds) => r.W[T(ds) - t0];
  const mm = new Map(); for (const [ds, k, a] of log) { const w = W(ds); (a > 0 ? buys : sells).push(Math.abs(a) / w); mm.set(ds.slice(0, 7), (mm.get(ds.slice(0, 7)) || 0) + 1); }
  perMonth.push(...mm.values()); fullM.push([...mm.values()].filter((x) => x >= 10).length / Math.max(1, (TEND - t0) / 30.44));
}
console.log(`покупка ETF: размер в долях счёта мед ${pct(q(buys, 0.5), 1)}% p10 ${pct(q(buys, 0.1), 1)}% p90 ${pct(q(buys, 0.9), 1)}% | продажа: мед ${pct(q(sells, 0.5), 1)}% p10 ${pct(q(sells, 0.1), 1)}% p90 ${pct(q(sells, 0.9), 1)}%`);
console.log(`сделок в месяце (где были): мед ${q(perMonth, 0.5)} p90 ${q(perMonth, 0.9)}; доля месяцев с лимитом 10 — мед ${pct(q(fullM, 0.5), 1)}% p90 ${pct(q(fullM, 0.9), 1)}%; продаж ${sells.length} / покупок ${buys.length}`);
// пример: старт 2025-01-01, 15 000 ₪
for (const s0 of ['2025-01-01', '2025-12-01']) {
  const t0 = T(s0), log = [], sh = F.fixShadow(t0, { f: 1, r: 0, stk: STK, key: 'r6' }), r = F.fx(trackCfg(10, sh, C), t0, { stk: STK, log }); nv++;
  console.log(`\n=== пример: старт ${s0}, 15 000 ₪ → ${Math.round(15000 * r.W[r.W.length - 1])} ₪ на ${day(TEND)} (сделок ${log.length}) ===`);
  for (const [ds, k, a] of log) { const d = T(ds) - t0; console.log(`${ds} ${a > 0 ? 'купить' : 'продать'} ${k} ${Math.round(Math.abs(a) * 15000)} ₪ (${pct(Math.abs(a) / r.W[d], 0)}% счёта) | счёт ${Math.round(r.W[d] * 15000)} ₪, в рынке ${pct(r.INV[d], 0)}%`); }
  const d = r.W.length - 1; console.log(`на ${day(TEND)}: в рынке ${pct(r.INV[d], 0)}%; тень: ${[0, 1, 2].map((k) => L.NM[k] + ' ' + pct(sh.V[k][d] / sh.W[d], 0) + '%').join(', ')}, кэш ${pct([0, 1, 2].reduce((a, k) => a + sh.C[k][d], 0) / sh.W[d], 0)}%`);
}
console.log('вариантов 1 (иллюстрация точки C; прогонов', nv + ')');
