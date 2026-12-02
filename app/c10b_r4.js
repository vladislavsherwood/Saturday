/* c10b круг 4: проверка движка смеси (K = 1 = panicx_sim.edge; K одинаковых = одному) и первые смеси к combo8 на чистой выборке. Лог scratchpad/c10b/r4.txt */
const B = require('./c10b_lib.js'), { L, P, MX, V, pol, rep, one } = B;
B.tee('r4');
// 1. равенство
let mx = 0, n = 0, wst = '';
for (const g of ['sel', 'ex', 'rnd', 'n100', 'mine']) for (const X of L.G[g]) for (const nm of Object.keys(V)) for (const lag of [0, 1]) for (const part of ['full', 'h1', 'h2']) {
  const a = P.edge(X, V[nm], lag, part, false, pol).e, b = MX.edgeMix(X, [V[nm]], lag, part, pol).e; const d = Math.abs(Math.log1p(a / 100) - Math.log1p(b / 100)); n++; if (d > mx) { mx = d; wst = `${X.name} ${nm} ${lag} ${part} ${a} ${b}`; } }
console.log(`K = 1: ${n} прогонов, наибольшее расхождение лога ${mx.toExponential(2)} ${wst}`);
mx = 0; for (const g of ['sel', 'ex']) for (const X of L.G[g]) for (const lag of [0, 1]) for (const mode of ['mean', 'median', 'vote']) { const a = P.edge(X, V.c8, lag, 'full', false, pol).e, b = MX.edgeMix(X, [V.c8, V.c8, V.c8], lag, 'full', pol, { mode }).e; mx = Math.max(mx, Math.abs(Math.log1p(a / 100) - Math.log1p(b / 100))); }
console.log(`K = 3 одинаковых (mean/median/vote): наибольшее расхождение ${mx.toExponential(2)}`);
// 2. одиночные версии к combo8
console.log('\n=== одиночные версии к combo8 (чистая выборка) ===');
for (const nm of ['c4', 'c5', 'c6', 'c7', 'c9o']) console.log(rep(nm, one(V[nm])).s);
// 3. первые смеси
console.log('\n=== смеси к combo8 ===');
const S = (ks, mx) => ({ Ss: ks.map((k) => V[k]), mx });
const M = [
  ['среднее 7+8', S(['c7', 'c8'], { mode: 'mean' })],
  ['среднее 6+7+8', S(['c6', 'c7', 'c8'], { mode: 'mean' })],
  ['среднее 5+6+7+8', S(['c5', 'c6', 'c7', 'c8'], { mode: 'mean' })],
  ['среднее 4…8', S(['c4', 'c5', 'c6', 'c7', 'c8'], { mode: 'mean' })],
  ['медиана 6+7+8', S(['c6', 'c7', 'c8'], { mode: 'median' })],
  ['медиана 5+6+7+8+c9o', S(['c5', 'c6', 'c7', 'c8', 'c9o'], { mode: 'median' })],
  ['голос 6+7+8 (>½)', S(['c6', 'c7', 'c8'], { mode: 'vote', q: 0.5 })],
  ['голос 5+6+7+8+c9o (>½)', S(['c5', 'c6', 'c7', 'c8', 'c9o'], { mode: 'vote', q: 0.5 })],
  ['подсчета 6+7+8 (справка)', S(['c6', 'c7', 'c8'], { mode: 'acct' })],
];
for (const [nm, sp] of M) console.log(rep(nm, sp).s);
