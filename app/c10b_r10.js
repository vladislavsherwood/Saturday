/* c10b круг 10: монеты пользователя (реальная история, чистые данные не трогают их — все 14 чистые) — combo8 против смесей; решения версий «сегодня» (последний день стенда). Лог scratchpad/c10b/r10.txt */
const B = require('./c10b_lib.js'), { L, P, MX, V, pol, BY, C } = B;
const K = require('./c8_lib.js');
B.tee('r10');
const LIT = K.makeCoin('LIT', 'ohlcv_LIT39125_USD.json', 'alt');
const coins = [...C.MINE.map((nm) => BY[nm]).filter(Boolean), LIT];
console.log('сбойные среди монет пользователя: ' + (coins.filter((X) => B.CL.isBad(X)).map((X) => X.name).join(', ') || 'нет'));
const SP = { combo8: [[V.c8], { mode: 'mean' }], c9o: [[V.c9o], { mode: 'mean' }], combo7: [[V.c7], { mode: 'mean' }], 'ср 7+8': [[V.c7, V.c8], { mode: 'mean' }], 'ср 6+7+8': [[V.c6, V.c7, V.c8], { mode: 'mean' }], 'точн 7+8': [[V.c7, V.c8], { mode: 'hedge', eta: 1000, W: 730, src: 'btc', btc: BY.BTC }] };
const E = (X, Ss, mx, from) => { const Y = from ? C.A.cut(X, from) : X; return Math.min(MX.edgeMix(Y, Ss, 0, 'full', pol, mx).e, MX.edgeMix(Y, Ss, 1, 'full', pol, mx).e); };
console.log('\n=== монеты пользователя, % к DCA (худший сдвиг 0/1): вся история | с 2025-01-01 с нуля === ' + Object.keys(SP).join(' / '));
for (const X of coins) {
  const full = Object.values(SP).map(([Ss, mx]) => Math.round(E(X, Ss, mx)));
  const rec = X.t[0] < B.N.T('2025-01-01') ? Object.values(SP).map(([Ss, mx]) => Math.round(E(X, Ss, { ...mx, btc: mx.btc ? C.A.cut(BY.BTC, '2025-01-01') : undefined }, '2025-01-01'))) : null;
  console.log(`${X.name}: ${full.join(' / ')} | ${rec ? rec.join(' / ') : '—'}`);
}
// решение «сегодня» по версиям: правило, сработавшее по последнему дню
console.log('\n=== решение на завтра по последнему дню стенда (act первого сработавшего правила; 1 — только взнос) ===');
for (const X of coins) {
  const j = X.n - 1, row = [];
  for (const nm of ['c5', 'c6', 'c7', 'c8', 'c9o']) { const R = MX.compile(X, V[nm].rules), q = MX.decide(R, j); row.push(`${nm} ${q >= 0 ? R[q].act : 1}`); }
  console.log(`${X.name} (${L.day(X.t[j])}): ${row.join(' | ')}`);
}
// как часто версии 6/7/8 в один день расходятся: одна продаёт, другая покупает из резерва (тогда «среднее act» в приложении нельзя записать одной долей)
{ let days = 0, conf = 0, sellMix = 0, diff = 0;
  for (const g of [...B.G3, 'n100']) for (const X of L.G[g]) { const Rs = [V.c6, V.c7, V.c8].map((S) => MX.compile(X, S.rules));
    for (let j = 0; j < X.n; j++) { const a = Rs.map((R) => { const q = MX.decide(R, j); return q >= 0 ? R[q].act : 1; }); days++;
      if (a.some((x) => x < 0) && a.some((x) => x > 1)) conf++; if (a.some((x) => x < 0) && a.some((x) => x >= 0)) sellMix++; if (Math.max(...a) !== Math.min(...a)) diff++; } }
  console.log(`\nдней монет ${days}: версии 6/7/8 расходятся ${(100 * diff / days).toFixed(1)}%; продажа у одной и не-продажа у другой ${(100 * sellMix / days).toFixed(2)}%; продажа и покупка из резерва в один день ${(100 * conf / days).toFixed(3)}%`); }
