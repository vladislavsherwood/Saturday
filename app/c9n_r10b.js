// c9n, круг 10: сколько итога combo8 по монетам дают сбойные минимумы (монеты с > 3 днями минимума < 40% вчерашнего закрытия) — ловушка с фитилями и без, по монете. Лог r10b.txt
const N = require('./c9n_lib.js'), { L, C, P } = N; const F = require('./c9n_pf.js'); N.tee('r10b');
const noW = { ...N.POLU }; delete noW.wick;
const rows = [];
for (const g of ['sel', 'ex', 'rnd', 'n100']) for (const X of L.G[g]) { const e = (pol) => Math.min(P.edge(X, C.mini, 0, 'full', false, pol).e, P.edge(X, C.mini, 1, 'full', false, pol).e);
  let w = 0; for (let i = 1; i < X.n; i++) if (X.l[i] < 0.4 * X.c[i - 1]) w++;
  rows.push({ g, nm: X.name, bad: F.badWick(X), w, d: Math.log1p(e(N.POLU) / 100) - Math.log1p(e(noW) / 100) }); }
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
for (const bad of [true, false]) { const r = rows.filter((x) => x.bad === bad); console.log(`${bad ? 'сбойные минимумы' : 'чистые'}: монет ${r.length}, вклад ловушки для фитилей (лог итога к DCA, с ловушкой − без) средний ${mean(r.map((x) => x.d)).toFixed(3)}, медиана ${r.map((x) => x.d).sort((a, b) => a - b)[r.length >> 1].toFixed(3)}`); }
console.log('сбойные (дней < 40%, вклад ловушки): ' + rows.filter((x) => x.bad).sort((a, b) => b.d - a.d).map((x) => `${x.nm}[${x.g}] ${x.w} д ${x.d >= 0 ? '+' : ''}${x.d.toFixed(2)}`).join(', '));
