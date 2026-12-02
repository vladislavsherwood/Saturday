/* c10b круг 2: ловушка для фитилей и отложенная паника combo8 на чистой выборке против исходной (research/c10b_journal.md). Лог scratchpad/c10b/r2.txt */
const fs = require('fs');
const N = require('./c9n_lib.js'), { L, C, P } = N;
const CL = require('./c10b_clean.js'), P2 = require('./panicx_p2.js');
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10b/';
const OUT = LOG + 'r2.txt'; fs.writeFileSync(OUT, ''); const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(OUT, s + '\n'); };
const C8 = N.C8, polW = C.polW, W = polW.wick;
const wk = (o) => ({ ...polW, wick: { ...W, ...o } });
const V = [
  ['без ловушки', { ...polW, wick: null }],
  ['доли ×0,5', wk({ lv: W.lv.map(([k, f]) => [k, f * 0.5]) })],
  ['доли ×1,5', wk({ lv: W.lv.map(([k, f]) => [k, f * 1.5]) })],
  ['уровни −20/−35/−50', wk({ lv: [[0.2, 0.15], [0.35, 0.25], [0.5, 0.35]] })],
  ['уровни −30/−45/−65', wk({ lv: [[0.3, 0.15], [0.45, 0.25], [0.65, 0.35]] })],
  ['только −25%', wk({ lv: [[0.25, 0.15]] })],
  ['только −40/−60%', wk({ lv: [[0.4, 0.25], [0.6, 0.35]] })],
  ['раз в 1 день', wk({ every: 1 })],
  ['раз в 5 дней', wk({ every: 5 })],
  ['паника без откладывания', { wick: W }],
  ['отложенная ×1', { ...P2.Boost(1, { k: 0, A: 0 }), wick: W }],
  ['отложенная ×1,5', { ...P2.Boost(1.5, { k: 0, A: 0 }), wick: W }],
  ['отложенная ×3', { ...P2.Boost(3, { k: 0, A: 0 }), wick: W }],
];
const L1 = (e) => Math.log1p(e / 100);
const E = (X, S, pol) => Math.min(P.edge(X, S, 0, 'full', false, pol).e, P.edge(X, S, 1, 'full', false, pol).e);
const res = {};
for (const mode of ['none', 'drop']) {
  const r = CL.apply(L.G, { mode }); P.setBaseline(C8, polW);
  log(`\n=== данные: ${mode === 'none' ? 'исходные (181 + mine)' : 'чистые (исключено ' + r.excluded.length + ')'} | основа combo8 polW: ${['sel', 'ex', 'rnd'].map((g) => L.G[g].length).join('/')} / n100 ${L.G.n100.length} ===`);
  for (const [nm, pol] of V) { const x = C.run(nm, C8, pol, { w: 28 }); res[mode + nm] = x; log(x.s); }
}
// монеты пользователя: вклад ловушки и отложенной паники
log('\n=== монеты пользователя: % к DCA (худший сдвиг 0/1): combo8 | без ловушки | без откладывания паники ===');
const by = {}; for (const g of ['sel', 'ex', 'rnd', 'n100', 'mine']) for (const X of L.G[g]) by[X.name] = by[X.name] || X;
for (const nm of C.MINE) { const X = by[nm]; if (!X) continue; const a = E(X, C8, polW), b = E(X, C8, V[0][1]), c = E(X, C8, V[9][1]);
  log(`${nm}: ${Math.round(a)} | ${Math.round(b)} (${(L1(a) - L1(b)).toFixed(3)}) | ${Math.round(c)} (${(L1(a) - L1(c)).toFixed(3)})`); }
