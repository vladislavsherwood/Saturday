/* c25 круг 3: перенос правила акций «ширина обвала» на монеты (пороги 0,907 / 0,673 без подбора). */
const Q = require('./c25_lib.js'), { L, mul } = Q; const W = 365;
function breadth() { const all = [], seen = new Set(); for (const g of ['sel', 'ex', 'rnd', 'n100']) for (const X of L.G[g]) if (!seen.has(X.name)) { seen.add(X.name); all.push(X); }
  const up = new Map(), n = new Map(); for (const X of all) { const p = Array.from(X.c, Math.log); let s = 0, s2 = 0, k = 0; const q = [];
    for (let i = 0; i < X.n; i++) { if (i) { const r = p[i] - p[i - 1]; if (isFinite(r)) { q.push(r); s += r; s2 += r * r; } else q.push(0); if (q.length > W) { const o = q[q.length - W - 1]; s -= o; s2 -= o * o; } } k = Math.min(q.length, W); if (k < W / 2) continue; const sd = Math.sqrt(Math.max(0, s2 / k - (s / k) ** 2) * W); let hi = -1e9; for (let j = Math.max(0, i - 2 * W + 1); j <= i; j++) if (p[j] > hi) hi = p[j]; const t = Math.round(X.t[i]); n.set(t, (n.get(t) || 0) + 1); if (hi - p[i] > sd) up.set(t, (up.get(t) || 0) + 1); } }
  const o = new Map(); for (const [t, k] of n) if (k >= 5) o.set(t, (up.get(t) || 0) / k); return o; }
const BR = breadth(), M = new WeakMap(); const w = (X) => { let a = M.get(X); if (!a) M.set(X, (a = Float64Array.from(X.t, (t) => { const v = BR.get(Math.round(t)); return v == null ? NaN : v; }))); return a; };
const act = (hi, lo, a1 = .907, a2 = .673) => (a, c) => { if (!(a > 1) || c.r.f === 'rev') return a; const v = w(c.X)[c.j]; return v > a1 ? mul(a, hi) : v < a2 ? mul(a, lo) : a; };
module.exports = { BR, w, act };
if (require.main === module) { const list = [['Б1 ширина ×1,5 / ×0,5', act(1.5, .5)], ['Б1а только ×1,5 при > 0,907', act(1.5, 1)], ['Б1б только ×0,5 при < 0,673', act(1, .5)]].map(([nm, a]) => ({ nm, o: { act: a }, late: 1 }));
  if (Q.main) { const t0 = Q.T('2014-01-01'), A = [...BR].filter(([t]) => t >= t0).sort((a, b) => a[0] - b[0]); let s = ''; for (let i = 0; i < A.length; i += 60) s += new Date(A[i][0] * 864e5).toISOString().slice(0, 7) + ' ' + A[i][1].toFixed(2) + '  '; console.log(s); console.log('дней > 0,907:', A.filter((x) => x[1] > .907).length, '< 0,673:', A.filter((x) => x[1] < .673).length, 'всего', A.length, 'последний', A[A.length - 1][1].toFixed(2)); }
  Q.run('r3', list); }
