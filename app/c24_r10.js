/* c24 круг 10: уточнённый счёт в стратегии: сигнал «дно» = счёт c23 ≥ 0,55 + обязательное условие (П1: BTC к Nasdaq 10 дн в нижних 10% прошлого; П2: MVRV в нижних 20% прошлого; П3: MVRV < 1).
   Докупить долю резерва / не продавать на страхе в день сигнала или 30 дн после. Строки полные; выбор — по Σ подбора. */
const Q = require('./c24_lib.js'), I = require('./c24_ind.js'), G23 = require('./c23_ind.js'); const L = [];
const S = (X, j) => G23.get(X, 'S')[j], D = (X, j) => G23.get(X, 'dd')[j], C0 = (X, j) => S(X, j) >= 0.55 && D(X, j) >= 30;
const SG = { исходный: C0, П1: (X, j) => C0(X, j) && I.p(X, 'resid_ndx10')[j] < 0.1, П2: (X, j) => C0(X, j) && I.p(X, 'mvrv')[j] < 0.2, П3: (X, j) => C0(X, j) && I.x(X, 'mvrv')[j] < 1 };
const W = new Map(); const since = (k) => { let w = W.get(k); if (!w) W.set(k, (w = new WeakMap())); return (X) => { let a = w.get(X); if (!a) { a = new Float64Array(X.n).fill(1e9); let l = -1e9; for (let j = 0; j < X.n; j++) { if (SG[k](X, j)) l = j; a[j] = j - l; } w.set(X, a); } return a; }; };
for (const k in SG) { const N = since(k); for (const v of [0.1, 0.5]) L.push({ nm: `${k}: докупить ${v} резерва/день`, o: { pol: (p, inW) => ({ ...p, extra: (c) => { const e = p.extra ? p.extra(c) : 0; return SG[k](c.X, c.j) && !inW(c.X, c.j) ? Math.min(1, (e || 0) + v) : e; } }) } });
  for (const [d, m] of [[0, 0], [30, 0.5], [30, 0]]) L.push({ nm: `${k}: продажи страха ×${m}, ${d} дн`, o: { act: (a, c) => (a < 0 && c.r.f === 'fear' && N(c.X)[c.j] <= d ? a * m || 1 : a) } }); }
Q.run('r10', L);
