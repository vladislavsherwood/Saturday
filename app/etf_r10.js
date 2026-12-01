/* etf, круг 10: что потоки показывают сейчас; монеты пользователя: черновик combo8 → с кандидатом А (для справки); равенство форм. Лог scratchpad/etf/r10.txt, данные r10.json */
const fs = require('fs');
const E = require('./etf_lib.js'), { C, L, K } = E;
E.tee('r10');
console.log('равенство форм (169 правил списком против мини + множитель с «У»):', E.eqCheck().toExponential(2));
const R = E.ROWS, n = R.length, b = (x) => (x / 1e9).toFixed(2);
console.log(`\nпоследние 15 торговых дней (млрд $; IBIT / GBTC+мини / остальные; цена BTC ≈ 21:00 UTC):`);
for (const d of R.slice(-15)) { const p = d.perEtfUsd || {}, ib = p.IBIT || 0, gb = (p.GBTC || 0) + (p.BTC || 0); console.log(`  ${d.date}: ${b(d.netFlowUsd).padStart(6)} | IBIT ${b(ib)} GBTC ${b(gb)} прочие ${b(d.netFlowUsd - ib - gb)} | BTC ${d.btcCloseUsd}`); }
const S = (k) => R.slice(-k).reduce((s, d) => s + d.netFlowUsd, 0) / 1e9;
console.log(`суммы: 5 дн ${S(5).toFixed(2)}, 10 дн ${S(10).toFixed(2)}, 20 дн ${S(20).toFixed(2)}, 60 дн ${S(60).toFixed(2)} млрд $`);
let run = 0; for (let i = n - 1; i >= 0 && R[i].netFlowUsd < 0; i--) run++; console.log(`серия оттока: ${run} торговых дней подряд`);
const nm = R.slice(-20).filter((d) => d.netFlowUsd < 0).length; console.log(`из последних 20 дней с оттоком: ${nm}`);
// худшие 10 дн за историю
const s10 = E.RF.ef_s10.map((x, i) => [x, R[i].date]).filter((x) => isFinite(x[0])).sort((a, b) => a[0] - b[0]);
console.log('самые сильные оттоки за 10 дн за историю: ' + s10.slice(0, 6).map(([x, d]) => `${d} ${x.toFixed(2)}`).join(', '));
console.log(`текущие признаки (на 2026-12-01, s = 1): ` + E.NAMES.map((k) => `${k.slice(3)} ${(+E.fAt(k, '2026-12-01')).toFixed(2)}`).join(', '));
const H = E.HB[n - 1], last = R[n - 1]; console.log(`BTC в ETF ≈ ${Math.round(H)} (по чистым активам ${b(last.totalNetAssetsUsd)} млрд $ / ${last.btcCloseUsd} = ${Math.round(last.totalNetAssetsUsd / last.btcCloseUsd)}), отток за 20 дн ≈ ${Math.round(R.slice(-20).reduce((s, d) => s + d.netFlowUsd / d.btcCloseUsd, 0))} BTC`);
const M = {}; R.forEach((d) => { const m = d.date.slice(0, 7); M[m] = (M[m] || 0) + d.netFlowUsd / 1e9; }); const ms = Object.entries(M).sort((a, b) => a[1] - b[1]); console.log('худшие месяцы: ' + ms.slice(0, 4).map(([m, v]) => `${m} ${v.toFixed(1)}`).join(', '));
const eth = (E.cur && require('./cache/etf_flows.json').eth.snapshot) || [];
if (eth.length) { const es = (k) => eth.slice(-k).reduce((s, d) => s + d.netFlowUsd, 0) / 1e9; console.log(`ETH ETF (снимок CoinStats, ${eth[0].date} … ${eth[eth.length - 1].date}): 5 дн ${es(5).toFixed(2)}, 10 дн ${es(10).toFixed(2)}, ${eth.length} дн ${es(eth.length).toFixed(2)} млрд $; дней с оттоком ${eth.filter((d) => d.netFlowUsd < 0).length} из ${eth.length}; ETH ${eth[eth.length - 1].ethUsd}`); }
// условия правил на последний день стенда и по календарю
const B = C.BY.BTC, jb = B.n - 1; console.log(`\nпоследний день стенда ${L.day(B.t[jb])}: ef_s10 ${B.ind.ef_s10[jb].toFixed(2)} (А: > 0,76 — ${B.ind.ef_s10[jb] > 0.76 ? 'да' : 'нет'}), c8_nbuy ${B.ind.c8_nbuy[jb]}, fng ${B.ind.fng[jb]}`);
for (const d of ['2026-11-15', '2026-11-20', '2026-11-25', '2026-12-01']) console.log(`  ${d}: ef_s10 ${E.fAt('ef_s10', d).toFixed(2)}, ef_z10 ${E.fAt('ef_z10', d).toFixed(2)}, ef_run ${E.fAt('ef_run', d)}`);
// монеты пользователя: основа → с А (для справки)
const A = E.pol(E.famM(['fear'], (I, j) => I.ef_s10[j] > 0.76 && I.age[j] > 540, 1.5));
const LIT = K.makeCoin('LIT', 'ohlcv_LIT39125_USD.json', 'alt'); E.EXTRA.push(LIT); E.regX(LIT);
const rows = [...C.MINE.map((nm) => [nm, C.BY[nm]]), ['LIT*', LIT]].map(([nm, X]) => ({ nm, d: C.E(X, E.C8, C.polW), m: C.E(X, C.mini, E.POLU), x: C.E(X, C.mini, A) }));
console.log('\nмонеты пользователя, итог к DCA %, вся история (худший из сдвигов 0/1): черновик combo8 (список) = мини → с А');
console.log('  ' + rows.map((r) => `${r.nm} ${Math.round(r.d)}${Math.abs(r.d - r.m) > 0.01 ? '(!' + Math.round(r.m) + ')' : ''} → ${Math.round(r.x)} (${C.sg(C.L1(r.x) - C.L1(r.d))})`).join(', '));
fs.writeFileSync(E.LOG + 'r10.json', JSON.stringify({ mine: rows }));
// история: что было с BTC после сильного оттока за 10 дн (первый день серии ef_s10 < −2,5 с разрывом ≥ 30 дн), цена TFTC (≈ 21:00 UTC)
{ const ev = []; let lastI = -99; E.RF.ef_s10.forEach((x, i) => { if (x < -2.5) { if (i - lastI > 21) ev.push(i); lastI = i; } });
  const fw = (i, k) => (i + k < n ? ((R[i + k].btcCloseUsd / R[i].btcCloseUsd - 1) * 100).toFixed(0) + '%' : '—');
  const mn = (i, k) => { let m = Infinity; for (let q = i; q <= Math.min(n - 1, i + k); q++) m = Math.min(m, R[q].btcCloseUsd); return ((m / R[i].btcCloseUsd - 1) * 100).toFixed(0) + '%'; };
  console.log('\nпосле сильного оттока (ef_s10 < −2,5 млрд $, первый день эпизода): BTC через 10 / 20 / 40 / 60 торговых дней, минимум за 40 дн');
  for (const i of ev) console.log(`  ${R[i].date} (s10 ${E.RF.ef_s10[i].toFixed(2)}, BTC ${R[i].btcCloseUsd}): ${fw(i, 10)} / ${fw(i, 20)} / ${fw(i, 40)} / ${fw(i, 60)}, мин ${mn(i, 40)}`); }
