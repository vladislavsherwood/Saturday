/* c10b круг 2б: плато долей ловушки на чистой выборке (×1,25 / ×1,5 / ×2) и кто худший на экзамене. Лог scratchpad/c10b/r2b.txt */
const fs = require('fs');
const N = require('./c9n_lib.js'), { L, C, P } = N; const CL = require('./c10b_clean.js');
const OUT = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10b/r2b.txt'; fs.writeFileSync(OUT, ''); const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(OUT, s + '\n'); };
const C8 = N.C8, polW = C.polW, W = polW.wick, wk = (m) => ({ ...polW, wick: { ...W, lv: W.lv.map(([k, f]) => [k, f * m]) } });
const E = (X, S, pol) => Math.min(P.edge(X, S, 0, 'full', false, pol).e, P.edge(X, S, 1, 'full', false, pol).e);
CL.apply(L.G, { mode: 'drop' }); P.setBaseline(C8, polW);
for (const m of [1.25, 1.5, 2]) { const x = C.run('доли ×' + m, C8, wk(m), { w: 14 }); log(x.s); }
for (const g of ['sel', 'ex']) { const w = L.G[g].map((X) => [X.name, E(X, C8, polW), E(X, C8, wk(1.5))]).sort((a, b) => a[1] - b[1]).slice(0, 3); log(g, 'худшие (combo8 → ×1,5):', w.map(([n, a, b]) => `${n} ${a.toFixed(0)}→${b.toFixed(0)}`).join(', ')); }
