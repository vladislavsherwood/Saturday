/* c10b круг 10: итог. (1) «пила» сбойных принтов (c10d круг 6: закрытие отклоняется от медианы 5 дней больше чем в 1,5 раза) — есть ли она у монет чистой выборки c10b
   и меняет ли вывод по W15; (2) монеты пользователя сегодня: решение combo8 на завтра по последнему дню стенда и заявки ловушки combo8 / W15. Лог scratchpad/c10b/r10.txt */
const fs = require('fs');
const N = require('./c9n_lib.js'), { L, C, P, K } = N;
const CL = require('./c10b_clean.js'), MX = require('./c10b_mix.js');
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10b/';
const OUT = LOG + 'r10.txt'; fs.writeFileSync(OUT, ''); const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(OUT, s + '\n'); };
const C8 = N.C8, polW = C.polW, W = polW.wick;
const W15 = { ...polW, wick: { ...W, lv: W.lv.map(([k, f]) => [k, f * 1.5]) } };
CL.apply(L.G, { mode: 'drop' }); P.setBaseline(C8, polW);
// (1) пила: дни, где закрытие отклонилось от медианы закрытий i−2…i+2 больше чем в 1,5 раза
const saw = (X) => { let n = 0; for (let i = 2; i < X.n - 2; i++) { const m = [X.c[i - 2], X.c[i - 1], X.c[i], X.c[i + 1], X.c[i + 2]].sort((a, b) => a - b)[2]; const r = X.c[i] / m; if (r > 1.5 || r < 1 / 1.5) n++; } return n; };
const all = []; for (const g of ['sel', 'ex', 'rnd', 'n100', 'mine']) for (const X of L.G[g]) all.push({ X, g, n: saw(X) });
const hit = all.filter((o) => o.n > 3).sort((a, b) => b.n - a.n);
log(`пила (> 3 дней с закрытием вне ×1,5 от медианы 5 дн) у монет чистой выборки: ${hit.length} из ${all.length}: ` + hit.map((o) => `${o.X.name}/${o.g} ${o.n}`).join(', '));
if (hit.length) {
  const bad = new Set(hit.map((o) => o.X.name)); const keep = {};
  for (const g of ['sel', 'ex', 'rnd', 'n100']) { keep[g] = L.G[g]; L.G[g] = L.G[g].filter((X) => !bad.has(X.name)); }
  P.setBaseline(C8, polW);
  const x = C.run('W15 без монет с пилой', C8, W15, { w: 30 }); log(`${['sel', 'ex', 'rnd'].map((g) => L.G[g].length).join('/')} / n100 ${L.G.n100.length}: ` + x.s + (x.w ? ' || ' + x.w : ''));
  for (const g in keep) L.G[g] = keep[g]; P.setBaseline(C8, polW);
}
// (2) сегодня: решение combo8 на завтра (act первого сработавшего правила; 1 — только взнос) и заявки ловушки от последнего закрытия
const BY = {}; for (const g of ['sel', 'ex', 'rnd', 'n100', 'mine']) for (const X of L.G[g]) BY[X.name] = BY[X.name] || X;
const LIT = K.makeCoin('LIT', 'ohlcv_LIT39125_USD.json', 'alt');
const coins = [...C.MINE.map((nm) => BY[nm]).filter(Boolean), LIT];
log('\n=== монеты пользователя: последний день стенда, рост за 30 дн, решение combo8 на завтра, заявки ловушки (−25/−40/−60% от закрытия): combo8 → W15 ===');
for (const X of coins) {
  const j = X.n - 1, R = MX.compile(X, C8.rules), q = MX.decide(R, j), a = q >= 0 ? R[q].act : 1;
  const what = a < 0 ? `продать ${Math.round(-a * 1000) / 10}% позиции` : a > 1 ? `взнос + ${Math.round((a - 1) * 1000) / 10}% резерва` : a === 1 ? 'только взнос' : `взнос × ${a}`;
  const r30 = (X.c[j] / X.c[j - 30] - 1) * 100, age = X.ind.age[j];
  const lim = W.lv.map(([k]) => (X.c[j] * (1 - k)).toPrecision(3)).join(' / ');
  log(`${X.name.padEnd(9)} ${L.day(X.t[j])} ${r30 >= 0 ? '+' : ''}${r30.toFixed(0)}% за 30 дн | ${what} (правило ${q}) | лимиты ${lim}${age > (W.age || 60) ? '' : ' (монете < 60 дн — заявок нет)'}; доли резерва 15/25/35% → 22,5/37,5/52,5%`);
}
