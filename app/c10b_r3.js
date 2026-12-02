/* c10b круг 3: сравнение версий (combo4 … combo8, c9o-best) на исходной и чистой выборке — как cmp_all.js, но на стенде c9n (все индикаторы c8) и к combo8 (research/c10b_journal.md).
   Лог scratchpad/c10b/r3.txt */
const fs = require('fs');
const N = require('./c9n_lib.js'), { L, C, P } = N; const CL = require('./c10b_clean.js');
const OUT = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10b/r3.txt'; fs.writeFileSync(OUT, ''); const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(OUT, s + '\n'); };
const ld = (f) => { const S = L.clone(C.S6); S.rules = require('./found/' + f).rules.map((r) => JSON.parse(JSON.stringify({ act: r.act, conds: r.conds }))); return S; };
const V = { combo4: ld('combo4-best.json'), combo5: ld('combo5-best.json'), combo6: ld('combo6-best.json'), 'combo7': ld('combo7-draft.json'), combo8: ld('combo8-draft.json'), c9o: ld('c9o-best.json') };
const pairs = [['c9o', 'combo8'], ['combo8', 'combo7'], ['combo7', 'combo6'], ['combo8', 'combo6'], ['combo6', 'combo5'], ['combo5', 'combo4']];
const E = (X, S, pol) => Math.min(P.edge(X, S, 0, 'full', false, pol).e, P.edge(X, S, 1, 'full', false, pol).e);
for (const mode of ['none', 'drop']) {
  CL.apply(L.G, { mode });
  log(`\n=== данные: ${mode === 'none' ? 'исходные' : 'чистые'} (sel/ex/rnd ${['sel', 'ex', 'rnd'].map((g) => L.G[g].length).join('/')}, n100 ${L.G.n100.length}); политика polW у всех ===`);
  for (const [a, b] of pairs) { P.setBaseline(V[b], C.polW); log(C.run(`${a} к ${b}`, V[a], C.polW, { w: 20 }).s); }
}
log('\n=== монеты пользователя, % к DCA (худший сдвиг 0/1, вся история): ' + Object.keys(V).join(' / '));
const by = {}; for (const g of ['sel', 'ex', 'rnd', 'n100', 'mine']) for (const X of L.G[g]) by[X.name] = by[X.name] || X;
for (const nm of C.MINE) { const X = by[nm]; if (X) log(nm + ': ' + Object.values(V).map((S) => Math.round(E(X, S, C.polW))).join(' / ')); }
