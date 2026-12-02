/* c10a круг 2: прямая замена спота опционами в днях сигналов combo8.
   (а) покрытый колл вместо доли φ продажи (страйк +m, срок d); варианты — только продажи «вершины/эйфории/пампа» (top/euph/pump/qt), только при высокой IV (c10_ivp > 0,8);
   (б) проданный пут вместо доли ψ покупки из резерва (страйк −m, срок d); варианты — только правила паники / только прочие покупки. Цена — центральная (круг 1). */
const A = require('./c10a_lib.js'); A.tee('r2'); require('./c10a_cal_apply.js')(A);
const TOP = new Set(['top', 'euph', 'pump', 'qt', 'alt']);
let nv = 0; const res = [];
const go = (nm, o) => { nv++; const d = A.delta(A.mkOpt(o)); res.push([nm, A.mean(d)]); console.log(A.line(nm, d)); };
// доля продаж по семьям (BTC/ETH/SOL, сдвиг 0)
for (const X of A.XS) { const tr = A.P.edge(X, A.C8, 0, 'full', true, A.C.polW).tr, by = {}; let tot = 0; for (const t of tr) if (t.s < 0) { const r = A.C8.rules.filter((r) => r.conds.every((cd) => X.ind[cd.ind])); } console.log(X.name, 'сделок', tr.length); }
console.log('--- (а) покрытый колл вместо продажи');
for (const phi of [0.25, 0.5, 1]) for (const [m, d] of [[0, 7], [0.05, 7], [0.1, 30], [0.2, 30]]) go(`cc φ${phi} +${m * 100}% ${d}д`, { cc: { phi, m, d } });
for (const [m, d] of [[0.05, 7], [0.1, 30], [0.2, 30]]) go(`cc φ0.5 +${m * 100}% ${d}д вершина`, { cc: { phi: 0.5, m, d, when: (X, j, a, r) => TOP.has(A.famOf(r)) } });
for (const [m, d] of [[0.05, 7], [0.1, 30], [0.2, 30]]) go(`cc φ0.5 +${m * 100}% ${d}д IV>p80`, { cc: { phi: 0.5, m, d, when: (X, j) => X.ind.c10_ivp[j] > 0.8 } });
console.log('--- (б) пут вместо покупки из резерва');
for (const psi of [0.25, 0.5, 1]) for (const [m, d] of [[0, 7], [0.05, 14], [0.1, 30]]) go(`csp ψ${psi} −${m * 100}% ${d}д`, { csp: { psi, m, d } });
for (const [m, d] of [[0, 7], [0.05, 14]]) { go(`csp ψ0.5 −${m * 100}% ${d}д паника`, { csp: { psi: 0.5, m, d, when: (X, j, a, r) => r && A.P.isP ? require('./panicx_sim.js').isP(r) : false } });
  go(`csp ψ0.5 −${m * 100}% ${d}д не паника`, { csp: { psi: 0.5, m, d, when: (X, j, a, r) => r && !require('./panicx_sim.js').isP(r) } }); }
console.log('вариантов', nv, 'лучший', res.sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0] + ' ' + A.f3(x[1])).join('; '));
