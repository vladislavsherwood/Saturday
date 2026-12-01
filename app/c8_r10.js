/* c8, круг 10: итоговый кандидат c8-best = черновик combo7 + «У» (покупки ×1,5, если в этот день выполнены ≥ 3 из 9 правил покупки combo7; не мемы).
   Сравнение с черновиком и combo6, разворот в список правил и проверка равенства форм, монеты пользователя (+ LIT на собранном ряду), правила для маржи,
   что говорят новые ряды сейчас. Запуск: node c8_r10.js (лог scratchpad/c8/r10.txt, данные r10.json, margin_rules.json) */
const fs = require('fs');
const K = require('./c8_lib.js'), { C, L, P } = K, O = C.O, c = C.c;
K.tee('r10');
const UX = (ctx, f, a) => (f === 'buy' && a > 1 && ctx.X.ind.c8_nbuy[ctx.j] > 2.5 && ctx.X.ind.meme[ctx.j] < 0.5 ? K.buy(a, 1.5) : a);
const polU = K.pol(UX);
// список правил: перед каждым правилом семьи «покупки» (включая копии К1) — копия с условиями «У» и долей × 1,5 (по резерву)
const SX = O.preMod((r) => C.fam7(r) === 'buy', (r) => ({ act: C.buyAct(r.act, 1.5), conds: [...r.conds, c('c8_nbuy', '>', 2.5), c('meme', '<', 0.5)],
  c8: { family: 'У: ≥ 3 из 9 правил покупки выполнены и монета не мем → покупка из резерва ×1,5', act_was: r.act } }), C.S7);
console.log(`кандидат c8-best: список ${SX.rules.length} правил (черновик ${C.S7.rules.length}); мини ${C.mini.rules.length} + множитель`);
let mx = 0; for (const g of ['sel', 'ex', 'rnd', 'n100', 'mine']) for (const X of L.G[g]) for (const lag of [0, 1]) { const a = P.edge(X, SX, lag, 'full', false, C.polW).e, b = P.edge(X, C.mini, lag, 'full', false, polU).e; mx = Math.max(mx, Math.abs(Math.log1p(a / 100) - Math.log1p(b / 100))); }
console.log('наибольшее расхождение итога монеты (список против мини + множитель):', mx.toExponential(2));
const res = {};
O.base('c6'); console.log('к combo6:'); res.c6_d = C.run('черновик combo7 (151)', C.S7); res.c6_x = C.run('c8-best', SX);
O.base('c7'); console.log('к черновику combo7:'); res.c7_x = C.run('c8-best', SX); res.c7_mini = K.run('c8-best как мини + множитель', polU);
// монеты пользователя
const LIT = K.makeCoin('LIT', 'ohlcv_LIT39125_USD.json', 'alt');
const rows = [...C.MINE.map((nm) => [nm, C.BY[nm]]), ['LIT*', LIT]].map(([nm, X]) => ({ nm, d: C.E(X, C.S7, C.polW), x: C.E(X, SX, C.polW), n: X.n, from: L.day(X.t[0]) }));
console.log('\nмонеты пользователя, итог к DCA %, вся история ряда стенда (худший из сдвигов 0/1): черновик → c8-best (лог)');
console.log('  ' + rows.map((r) => `${r.nm} ${Math.round(r.d)} → ${Math.round(r.x)} (${C.sg(C.L1(r.x) - C.L1(r.d))})`).join(', '));
console.log('  * LIT — ряд собран из cache/ohlcv_LIT39125_USD.json (рыночные индикаторы с BTC по дате, свои пересчитаны); погрешность сборки на PUMP/HYPE/PENGU/FARTCOIN 2–13% итога');
const A = O.A, from = '2026-01-01';
const m26 = [...C.MINE.map((nm) => [nm, C.BY[nm]]), ['LIT*', LIT]].map(([nm, X]) => { if (X.t[X.n - 1] < C.T(from) + 30) return `${nm}: —`; const Y = X.t[0] >= C.T(from) ? X : A.cut(X, from); return `${nm} ${Math.round(A.E(Y, C.S7, C.polW))} → ${Math.round(A.E(Y, SX, C.polW))}`; });
console.log(`с ${from} с нуля (черновик → c8-best): ${m26.join(', ')}`);
// сколько покупок «У» было у монет пользователя
for (const [nm, X] of [...C.MINE.map((nm) => [nm, C.BY[nm]]), ['LIT*', LIT]]) { const d = []; for (let j = 0; j < X.n; j++) if (X.ind.c8_nbuy[j] > 2.5) d.push(L.day(X.t[j])); if (d.length) console.log(`  ${nm}: дней с ≥ 3 правилами покупки — ${d.length}, последние: ${d.slice(-3).join(', ')}`); }
// сейчас
const B = C.BY.BTC, jb = B.n - 1; const on = K.BUYR.map((cs, q) => (cs.every((cd) => { const v = B.ind[cd.ind][jb]; return cd.op === '<' ? v < cd.v : v > cd.v; }) ? q : -1)).filter((q) => q >= 0);
console.log(`\nсейчас (последний день стенда ${L.day(B.t[jb])}): правил покупки выполнено ${B.ind.c8_nbuy[jb]} (${on.join(', ') || 'нет'}); fng ${B.ind.fng[jb]}, usdt ${(+B.ind.usdt[jb]).toFixed(3)}, othd ${(+B.ind.othd[jb]).toFixed(1)}, usdtd ${(+B.ind.usdtd[jb]).toFixed(2)}, oidd30 ${(+B.ind.oidd30[jb]).toFixed(1)}`);
for (let k = 1; k <= 14; k++) { const j = jb - k; process.stdout.write(`${L.day(B.t[j]).slice(5)}:${B.ind.c8_nbuy[j]} `); } console.log('(дни назад: число правил покупки)');
for (const d of ['2026-11-12', '2026-11-30']) console.log(`новые ряды на ${d}: ` + ['c8_exr30', 'c8_exr90', 'c8_nf7', 'c8_puell', 'c8_st30', 'c8_st90', 'c8_basis7', 'c8_bp', 'c8_br50', 'c8_dispr', 'c8_corr', 'c8_sopr7'].map((k) => `${k.slice(3)} ${(+K.mAt(k, d)).toFixed(2)}`).join(', '));
const strip = (S) => S.rules.map(({ act, conds }) => ({ act, conds }));
fs.writeFileSync(K.LOG + 'margin_rules.json', JSON.stringify({ 'combo7-draft': strip(C.S7), 'c8-best': strip(SX) }));
const pack = (r) => ({ medians: C.G3.map((g) => Math.round(r.RS[g].all.med)).join('/'), income: +r.dseg.all.toFixed(3), big: +r.dseg.big.toFixed(3), alt: +r.dseg.alt.toFixed(3), meme: +r.dseg.meme.toFixed(3), strict: r.w ? '✗ ' + r.w : '✔', new100: r.n100 ? `${r.n100.m >= 0 ? '+' : ''}${r.n100.m.toFixed(3)} (${r.n100.u} лучше / ${r.n100.d} хуже)` : '', halves: `${r.hv.h1.toFixed(3)} / ${r.hv.h2.toFixed(3)}`, m81: `${r.m81.m.toFixed(4)} ${r.m81.u}/${r.m81.d}` });
fs.writeFileSync(K.LOG + 'r10.json', JSON.stringify({ res: Object.fromEntries(Object.entries(res).map(([k, r]) => [k, pack(r)])), mine: rows, m26, maxdiff: mx,
  insert: SX.rules.map((r, i) => (r.c8 ? { index0: i, ...r.c8, act: r.act, conds: r.conds } : null)).filter(Boolean), rules: strip(SX) }));
