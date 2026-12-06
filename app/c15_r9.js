/* c15 круг 9: итоговая таблица «полная combo8 → ETF-версия → ровный DCA» (кэш 0 и 4%) и разложение отставания по шагам (точка A). */
const L = require('./c15_lib.js'); L.tee('r9');
const { POL, shadow, etf, evalRun, trackCfg, dcaCfg, btcCfg, q, pct, sgn, T, STARTS, ONEPLUS } = L;
const A = { th: 0.25, sell: 0.03, sellRel: 0.6 };
let nv = 0; const OUT = {};
for (const y of [0, 0.04]) {
  const sh = (s) => shadow(POL.full, s, { y, key: 'full' });
  const ref = evalRun(sh);
  const rows = [
    ['полная combo8 (крипта, без налога)', () => ref],
    ['combo8 с налогом 25% на продажи', () => evalRun((s) => shadow(POL.full, s, { y, tax: 0.25, key: 'full' }))],
    ['ETF-версия A без лимита', () => evalRun((s) => etf(trackCfg(999, sh(s), A), s, { y }))],
    ['ETF-версия A, 15 сделок/мес', () => evalRun((s) => etf(trackCfg(15, sh(s), A), s, { y, fee: ONEPLUS }))],
    ['ETF-версия A, 10 сделок/мес (главная)', () => evalRun((s) => etf(trackCfg(10, sh(s), A), s, { y }))],
    ['ETF без продаж (A, 10/мес)', () => evalRun((s) => etf(trackCfg(10, sh(s), { ...A, sellRel: 1.01 }), s, { y }))],
    ['ровный DCA-10 (3 даты × 3 ETF)', () => evalRun((s) => etf(dcaCfg(10, [0, 7, 14]), s, { y }))],
    ['ровный DCA-15 (5 дат × 3 ETF)', () => evalRun((s) => etf(dcaCfg(15, [0, 4, 8, 12, 16]), s, { y }))],
    ['всё сразу при взносе (3 ETF)', () => evalRun((s) => etf(dcaCfg(10, [0]), s, { y }))],
    ['всё в BTC ровным DCA', () => evalRun((s) => etf(btcCfg(10, [0, 7, 14]), s, { y }))],
  ];
  const E = rows.map(([nm, f]) => { nv++; return [nm, f()]; });
  const dca = E[6][1];
  const i18 = STARTS.indexOf(T('2018-01-01')), i22 = STARTS.indexOf(T('2022-01-01'));
  console.log(`\n=== доход на кэш ${y * 100}% (взнос $1000/мес) ===`);
  console.log('| вариант | IRR мед | IRR p10 | ΔIRR к combo8 мед / p10 / худш | итог $ старт 2018-01 | итог $ старт 2022-01 | итог/вложено мед | p10 | лучше DCA-10 | лучше combo8 | просадка мед / худш | IRR 3 г мед | IRR 5 л мед | после ликвидации IRR мед |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const [nm, R] of E) {
    const ir = R.map((e) => e.end.irr), dI = R.map((e, i) => e.end.irr - ref[i].end.irr), mu = R.map((e) => e.end.val / e.end.inv), md = R.map((e) => e.end.mdd);
    const bD = R.filter((e, i) => e.end.val > dca[i].end.val + 1e-6).length / R.length, bC = R.filter((e, i) => e.end.val > ref[i].end.val + 1e-6).length / R.length;
    const y3 = q(R.filter((e) => e.y3).map((e) => e.y3.irr), 0.5), y5 = q(R.filter((e) => e.y5).map((e) => e.y5.irr), 0.5);
    const liq = R[0].end.irrL != null && !/полная/.test(nm) ? pct(q(R.map((e) => e.end.irrL), 0.5), 1) + '%' : '—';
    const f$ = (e) => '$' + Math.round(e.end.val).toLocaleString('en-US') + ` (вл. ${Math.round(e.end.inv / 1000)}k)`;
    console.log(`| ${nm} | ${pct(q(ir, 0.5), 1)}% | ${pct(q(ir, 0.1), 1)}% | ${sgn(q(dI, 0.5), 1)} / ${sgn(q(dI, 0.1), 1)} / ${sgn(Math.min(...dI), 1)} | ${f$(R[i18])} | ${f$(R[i22])} | ${q(mu, 0.5).toFixed(2)} | ${q(mu, 0.1).toFixed(2)} | ${pct(bD, 0)}% | ${pct(bC, 0)}% | ${pct(q(md, 0.5), 0)}% / ${pct(Math.min(...md), 0)}% | ${pct(y3, 1)}% | ${pct(y5, 1)}% | ${liq} |`);
  }
  OUT[y] = E.map(([nm, R]) => ({ nm, irrMed: q(R.map((e) => e.end.irr), 0.5), irrP10: q(R.map((e) => e.end.irr), 0.1) }));
  // разложение отставания (точка A, по шагам)
  if (y === 0) {
    console.log('\n— разложение отставания от полной combo8 (точка A; медиана / p10 ΔIRR, п. п.) —');
    const steps = [
      ['календарные дни крипты, без TER и налога, без лимита', (s) => etf(trackCfg(999, sh(s), { ...A, tax: 0 }), s, { y, ter: 0, tdOnly: false })],
      ['+ только дни торгов США', (s) => etf(trackCfg(999, sh(s), { ...A, tax: 0 }), s, { y, ter: 0 })],
      ['+ комиссия фонда 0,25%/год', (s) => etf(trackCfg(999, sh(s), { ...A, tax: 0 }), s, { y })],
      ['+ налог 25% на продажи', (s) => etf(trackCfg(999, sh(s), A), s, { y })],
      ['+ лимит 15 сделок/мес', (s) => etf(trackCfg(15, sh(s), A), s, { y, fee: ONEPLUS })],
      ['+ лимит 10 сделок/мес', (s) => etf(trackCfg(10, sh(s), A), s, { y })],
      ['+ без продаж (вместо продаж — не докупать)', (s) => etf(trackCfg(10, sh(s), { ...A, sellRel: 1.01 }), s, { y })],
    ];
    for (const [nm, f] of steps) { nv++; const R = evalRun(f); const dI = R.map((e, i) => e.end.irr - ref[i].end.irr), dL = R.map((e, i) => Math.log(e.end.val / ref[i].end.val));
      console.log(`${nm.padEnd(52)} ΔIRR мед ${sgn(q(dI, 0.5), 1)} p10 ${sgn(q(dI, 0.1), 1)} | Δлог итога мед ${sgn(q(dL, 0.5), 1)}% p10 ${sgn(q(dL, 0.1), 1)}%`); }
  }
}
console.log('вариантов', nv);
