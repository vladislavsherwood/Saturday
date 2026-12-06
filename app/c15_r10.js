/* c15 круг 10: по годам старта (медианы IRR combo8 / combo8 с налогом / ETF A-10 / DCA-10), сделки и продажи A по годам; состояние тени и ETF на конец ряда стенда. */
const L = require('./c15_lib.js'); L.tee('r10');
const { POL, shadow, etf, evalRun, trackCfg, dcaCfg, q, pct, day, T, TEND, NM, STARTS } = L;
const A = { th: 0.25, sell: 0.03, sellRel: 0.6 }, y = 0;
const sh = (s) => shadow(POL.full, s, { y, key: 'full' });
const ref = evalRun(sh), tx = evalRun((s) => shadow(POL.full, s, { y, tax: 0.25, key: 'full' }));
const ea = evalRun((s) => etf(trackCfg(10, sh(s), A), s, { y })), dc = evalRun((s) => etf(dcaCfg(10, [0, 7, 14]), s, { y }));
console.log('| год старта | combo8 | combo8+налог | ETF A-10 | DCA-10 | ETF A лучше DCA | ETF A лучше combo8+налог |'); console.log('|---|---|---|---|---|---|---|');
for (let yr = 2018; yr <= 2025; yr++) {
  const ix = STARTS.map((t, i) => i).filter((i) => new Date(STARTS[i] * 864e5).getUTCFullYear() === yr);
  const m = (E) => pct(q(ix.map((i) => E[i].end.irr), 0.5), 1) + '%';
  console.log(`| ${yr} | ${m(ref)} | ${m(tx)} | ${m(ea)} | ${m(dc)} | ${ix.filter((i) => ea[i].end.val > dc[i].end.val).length}/${ix.length} | ${ix.filter((i) => ea[i].end.val > tx[i].end.val).length}/${ix.length} |`);
}
// сделки ETF A по годам (старт 2018-01)
const log = []; const s0 = T('2018-01-01'); const r = etf(trackCfg(10, sh(s0), A), s0, { y, log });
const byY = {}; for (const [d, nm, amt] of log) { const yy = d.slice(0, 4); byY[yy] = byY[yy] || { b: 0, s: 0, mx: {} }; byY[yy][amt > 0 ? 'b' : 's']++; const mo = d.slice(0, 7); byY[yy].mx[mo] = (byY[yy].mx[mo] || 0) + 1; }
console.log('\nстарт 2018-01, ETF A-10: по годам покупок / продаж / макс. сделок в месяц');
for (const [yy, v] of Object.entries(byY)) console.log(yy, v.b, v.s, Math.max(...Object.values(v.mx)));
console.log('последние 25 сделок:'); for (const x of log.slice(-25)) console.log(x[0], x[1], Math.round(x[2]));
// состояние на конец ряда
for (const st of ['2018-01-01', '2022-01-01', '2025-01-01']) {
  const t0 = T(st), S = sh(t0), d = TEND - t0, E = etf(trackCfg(10, S, A), t0, { y });
  const fr = [0, 1, 2].map((k) => S.V[k][d] / S.W[d]);
  console.log(`старт ${st}: на ${day(TEND)} тень combo8 — доли ${NM.map((n, k) => n + ' ' + pct(fr[k], 0) + '%').join(', ')}, кэш ${pct(1 - fr[0] - fr[1] - fr[2], 0)}%; ETF — кэш ${pct(E.cash / E.W[d], 0)}%`);
}
