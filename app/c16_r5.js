/* c16 круг 5: итоговая таблица. Точка C: тень = combo8 на самой сумме (f — в рынок в день старта, остальное — резерв), ETF следит: покупка при разрыве > 2% счёта,
   продажа при разрыве > 1% счёта и > 65% позиции, ≤ 10 сделок/мес. Против баз, против combo8 со взносами, по годам старта, поведение (доля в рынке, «нет пороха»). */
const F = require('./c16_lib.js'); const { L } = F; F.tee('r5');
const { trackCfg, pct, q, T, TEND, STARTS, shadow, etf, res, POL, H1END } = L; const STK = F.STK; let nv = 0;
const C = { th: 0, thw: 0.02, sell: 0.01, sellRel: 0.65, tax: 0 };
const CRF = { ter: 0, tdOnly: false, fee: (a) => 0.001 * a };
const main = (f, o = {}, fo = {}) => (s) => F.fx(trackCfg(10, F.fixShadow(s, { f, r: 1 - f, stk: STK, key: 'r5', ...o }), C), s, { stk: STK, ...fo });
const rows = [
  ['**C: всё в день старта, дальше combo8 из резерва (ETF, лимит 10)**', main(1)],
  ['C, f 50% в день старта', main(0.5)],
  ['C, кэш 4%', main(1, { y: 0.04 }, { y: 0.04 })],
  ['C без стейкинга', main(1, { stk: [0, 0, 0] }, { stk: [0, 0, 0] })],
  ['C, исполнение на день позже', (s) => F.fx(trackCfg(10, F.fixShadow(s, { f: 1, r: 0, stk: STK, key: 'r5' }), { ...C, dayLag: 1 }), s, { stk: STK })],
  ['та же сумма в combo8 равными взносами за 12 мес', (s) => F.fx(trackCfg(10, F.fixShadow(s, { f: 0, N: 365, stk: STK, key: 'r5' }), C), s, { stk: STK })],
  ['та же сумма в combo8 равными взносами за 24 мес', (s) => F.fx(trackCfg(10, F.fixShadow(s, { f: 0, N: 730, stk: STK, key: 'r5' }), C), s, { stk: STK })],
  ['купить всё (поровну) и держать', (s) => F.fx(F.lumpCfg(), s, { stk: STK })],
  ['равно за 6 мес и держать', (s) => F.fx(F.dcaNCfg(6), s, { stk: STK })],
  ['равно за 12 мес и держать', (s) => F.fx(F.dcaNCfg(12), s, { stk: STK })],
  ['равно за 24 мес и держать', (s) => F.fx(F.dcaNCfg(24), s, { stk: STK })],
  ['всё в BTC и держать', (s) => F.fx(F.lumpCfg(0), s, { stk: STK })],
  ['крипта: combo8 на сумме, всё в день старта (точно, каждый день)', (s) => F.asAcc(F.fixShadow(s, { f: 1, r: 0, key: 'r5c' }))],
  ['крипта: купить всё и держать', (s) => F.fx(F.lumpCfg(), s, CRF)],
];
const ER = rows.map(([nm, f]) => { nv++; return [nm, F.evalF(f)]; });
const LUMP = ER[7][1], CRL = ER[13][1];
const P = (x) => pct(x, 0) + '%', M = (x) => x.toFixed(2);
console.log('=== фиксированная сумма: 96 стартов 2018-01…2025-12, итог 12.11.2026 (ETF + стейкинг ETH/SOL, TER 0,25%, кэш 0%) ===');
console.log('| вариант | итог/старт мед | p10 | худш | CAGR мед | p10 | худш | CAGR 1 г мед / p10 | 3 г мед / p10 | 5 л мед / p10 | просадка мед / худш | в рынке | сделок/мес | лучше «купить всё» | подбор мед / p10 (31.12.22) | проверка мед / p10 / худш |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const SUM = {};
for (const [i, [nm, E]] of ER.entries()) {
  const base = i >= 12 ? CRL : LUMP; const a = F.sumF(E, 'end', 'all', base), y1 = F.sumF(E, 'y1'), y3 = F.sumF(E, 'y3'), y5 = F.sumF(E, 'y5'), h = F.sumF(E, 'h1', 'tune'), ts = F.sumF(E, 'end', 'test');
  SUM[nm] = { a, y1, y3, y5, h, ts, tpm: F.tpm(E) };
  console.log(`| ${nm} | ${M(a.mMed)} | ${M(a.mP10)} | ${M(a.mMin)} | ${P(a.cMed)} | ${P(a.cP10)} | ${P(a.cMin)} | ${P(y1.cMed)} / ${P(y1.cP10)} | ${P(y3.cMed)} / ${P(y3.cP10)} | ${P(y5.cMed)} / ${P(y5.cP10)} | ${P(a.ddMed)} / ${P(a.ddMin)} | ${P(a.inv)} | ${F.f2(F.tpm(E), 1)} | ${nm.includes('купить всё') ? '—' : P(a.better)} | ${M(h.mMed)} / ${M(h.mP10)} | ${M(ts.mMed)} / ${M(ts.mP10)} / ${M(ts.mMin)} |`);
}
// эталон: combo8 со взносами
console.log('\n=== combo8 со взносами ($1000/мес): IRR (деньги), TWR (индекс), итог/вложено, по горизонтам ===');
function twrN(r, dEnd) { let nav = 1, pk = 1, mdd = 0; for (let d = 1; d <= dEnd; d++) { const p = r.W[d - 1]; if (p > 0) { nav *= (r.W[d] - r.DEP[d]) / p; pk = Math.max(pk, nav); mdd = Math.min(mdd, nav / pk - 1); } } return { nav, mdd }; }
const ADDY = L.ADDY;
const shS = (s) => shadow(POL.full, s, { stk: STK, key: 'full' }), sh0 = (s) => shadow(POL.full, s, { key: 'full' });
const refs = [['ETF B-10 + стейкинг (c15)', (s) => etf(trackCfg(10, shS(s), { th: 0.25, sell: 0.01, sellRel: 0.65, tax: 0 }), s, { stk: STK })], ['combo8 со взносами (крипта)', sh0]];
const REF = {};
for (const [nm, f] of refs) {
  nv++; const R = STARTS.map((t0) => { const r = f(t0), e = res(r, TEND), tw = twrN(r, TEND - t0), yrs = (TEND - t0) / 365.25; const o = { t0, irr: e.irr, mult: e.val / e.inv, twr: Math.pow(tw.nav, 1 / yrs) - 1, mdd: tw.mdd };
    for (const yy of [1, 3, 5]) { const te = ADDY(t0, yy); if (te <= TEND) { const e2 = res(r, te); o['irr' + yy] = e2.irr; o['twr' + yy] = Math.pow(twrN(r, te - t0).nav, 1 / yy) - 1; } }
    const inv = []; for (let d = 0; d < r.W.length; d++) if (r.V) inv.push((r.V[0][d] + r.V[1][d] + r.V[2][d]) / r.W[d]); o.inv = inv.length ? inv.reduce((a, b) => a + b, 0) / inv.length : NaN; return o; });
  REF[nm] = R; const g = (k, p) => q(R.filter((o) => o[k] != null).map((o) => o[k]), p);
  console.log(`${nm}: IRR мед ${P(g('irr', 0.5))} p10 ${P(g('irr', 0.1))} худш ${P(Math.min(...R.map((o) => o.irr)))} | TWR-CAGR мед ${P(g('twr', 0.5))} p10 ${P(g('twr', 0.1))} | итог/вложено мед ${M(g('mult', 0.5))} p10 ${M(g('mult', 0.1))} | IRR 1/3/5 л мед ${P(g('irr1', 0.5))} / ${P(g('irr3', 0.5))} / ${P(g('irr5', 0.5))} | TWR 1/3/5 л мед ${P(g('twr1', 0.5))} / ${P(g('twr3', 0.5))} / ${P(g('twr5', 0.5))} | просадка индекса мед ${P(g('mdd', 0.5))} худш ${P(Math.min(...R.map((o) => o.mdd)))}${R[0].inv === R[0].inv ? ' | в рынке ' + P(g('inv', 0.5)) : ''}`);
}
// по стартам: CAGR суммы C против IRR взносовой ETF B-10
{ const E = ER[0][1], R = REF['ETF B-10 + стейкинг (c15)']; const d = E.map((e, i) => e.end.cagr - R[i].irr), dT = E.map((e, i) => e.end.cagr - R[i].twr);
  console.log(`C (сумма) − ETF B-10 (взносы), по стартам: CAGR − IRR мед ${pct(q(d, 0.5), 1)} п.п. p10 ${pct(q(d, 0.1), 1)} худш ${pct(Math.min(...d), 1)}; CAGR − TWR мед ${pct(q(dT, 0.5), 1)} p10 ${pct(q(dT, 0.1), 1)}; CAGR > IRR в ${P(d.filter((x) => x > 0).length / d.length)} стартов`); }
// по годам старта
console.log('\n=== по годам старта: медиана итог/старт (CAGR) ===');
const pick = [0, 1, 5, 7, 9, 11, 12];
console.log('| год | ' + pick.map((i) => ER[i][0].replace(/\*\*/g, '')).join(' | ') + ' | взносы ETF B-10: IRR / итог/вложено |'); console.log('|---|' + pick.map(() => '---|').join('') + '---|');
for (let y = 2018; y <= 2025; y++) {
  const ix = STARTS.map((t, i) => i).filter((i) => new Date(STARTS[i] * 864e5).getUTCFullYear() === y);
  const cell = (E) => { const m = q(ix.map((i) => E[i].end.mult), 0.5), c = q(ix.map((i) => E[i].end.cagr), 0.5); return `${M(m)} (${P(c)})`; };
  const R = REF['ETF B-10 + стейкинг (c15)'];
  console.log(`| ${y} | ${pick.map((i) => cell(ER[i][1])).join(' | ')} | ${P(q(ix.map((i) => R[i].irr), 0.5))} / ${M(q(ix.map((i) => R[i].mult), 0.5))} |`);
}
// поведение: доля в рынке, «нет пороха», скорость забывания стартовой доли
console.log('\n=== поведение (крипто-тени, точно) ===');
{ const fr = [], dry = [], conv = [], dryC = [], frC = [];
  for (const t0 of STARTS) {
    const a = F.fixShadow(t0, { f: 1, r: 0, key: 'r5c' }), b = F.fixShadow(t0, { f: 0, r: 1, key: 'r5c' }), c = sh0(t0); const n = a.W.length; let s = 0, dr = 0, cv = -1, sC = 0, dC = 0;
    for (let d = 0; d < n; d++) { const ia = (a.V[0][d] + a.V[1][d] + a.V[2][d]) / a.W[d], ib = (b.V[0][d] + b.V[1][d] + b.V[2][d]) / b.W[d]; s += ia; if (ia > 0.95) dr++; if (cv < 0 && d > 0 && Math.abs(ia - ib) < 0.05) { let ok = true; for (let e = d; e < Math.min(n, d + 30); e++) { const xa = (a.V[0][e] + a.V[1][e] + a.V[2][e]) / a.W[e], xb = (b.V[0][e] + b.V[1][e] + b.V[2][e]) / b.W[e]; if (Math.abs(xa - xb) >= 0.05) { ok = false; break; } } if (ok) cv = d; }
      const ic = c.W[d] > 0 ? (c.V[0][d] + c.V[1][d] + c.V[2][d]) / c.W[d] : 0; sC += ic; if (ic > 0.95) dC++; }
    fr.push(s / n); dry.push(dr / n); conv.push(cv < 0 ? n : cv); frC.push(sC / n); dryC.push(dC / n);
  }
  console.log(`сумма (f 100%): доля в рынке мед ${P(q(fr, 0.5))}; дней «почти без резерва» (> 95% в рынке) мед ${P(q(dry, 0.5))} | взносы: доля в рынке мед ${P(q(frC, 0.5))}; дней > 95% мед ${P(q(dryC, 0.5))}`);
  console.log(`стартовая доля забывается (f 100% и f 0% расходятся < 5 п. п. 30 дней подряд): через мед ${q(conv, 0.5)} дн, p90 ${q(conv, 0.9)} дн`);
}
console.log('вариантов', nv);
module.exports = { SUM };
