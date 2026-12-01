/* etf, круг 0: стенд — основа c8-best (черновик combo8, 169 правил списком) = мини 23 + множитель с «У»; ряд потоков ETF и его признаки. Лог scratchpad/etf/r0.txt */
const E = require('./etf_lib.js'), { C, L } = E;
E.tee('r0');
let t = Date.now();
console.log('наибольшее расхождение итога монеты (169 правил списком против мини + множитель с «У»):', E.eqCheck().toExponential(2), `(${((Date.now() - t) / 1000).toFixed(1)} с)`);
C.run('черновик combo8 (169) к себе', E.C8, C.polW);
E.run('мини + множитель + «У» к черновику combo8', E.POLU);
C.run('черновик combo7 (151) к черновику combo8', C.S7, C.polW);
console.log(`\nпотоки ETF: ${E.ROWS.length} торговых дней ${E.ROWS[0].date} … ${E.ROWS[E.ROWS.length - 1].date}; H0 (BTC в ETF на старте, подгонка к TNA) = ${Math.round(E.H0)}; BTC в ETF сейчас ≈ ${Math.round(E.HB[E.HB.length - 1])}`);
// распределения признаков (по строкам)
const q = (a, p) => { const s = a.filter(isFinite).sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };
for (const k of E.NAMES) console.log(`${k.padEnd(8)} p05 ${(+q(E.RF[k], 0.05)).toFixed(2)} p20 ${(+q(E.RF[k], 0.2)).toFixed(2)} p50 ${(+q(E.RF[k], 0.5)).toFixed(2)} p80 ${(+q(E.RF[k], 0.8)).toFixed(2)} p95 ${(+q(E.RF[k], 0.95)).toFixed(2)}`);
// по месяцам: сумма потоков, млрд $
const M = {}; E.ROWS.forEach((d) => { const m = d.date.slice(0, 7); M[m] = (M[m] || 0) + d.netFlowUsd / 1e9; });
console.log('\nпоток по месяцам, млрд $: ' + Object.entries(M).map(([m, v]) => `${m} ${v.toFixed(1)}`).join(', '));
// проверка сдвига: значение на 2024-01-12 (s=1) — поток 2024-01-11
console.log('\nпроверка времени: ef_s5 на 2024-01-17 (s = 1):', E.fAt('ef_s5', '2024-01-17'), ' (известны 11, 12, 15, 16 — 4 дня); на 2024-01-18 (11, 12, 15, 16, 17 января):', E.fAt('ef_s5', '2024-01-18').toFixed(3));
const B = C.BY.BTC; for (const d of ['2024-08-05', '2025-04-08', '2025-11-21', '2026-11-12']) { const j = [...B.ind.t].indexOf(C.T(d)); console.log(d, 'BTC', B.c[j], E.NAMES.map((k) => `${k.slice(3)} ${(+B.ind[k][j]).toFixed(2)}`).join(' ')); }
