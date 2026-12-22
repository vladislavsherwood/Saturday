/* c23: «запах дна» и другие ряды круга 5 (scratchpad/c23/score.json) на дне монеты X (по дате; строка дня j известна к концу дня j). Только обёртки политики F75p, движок c22 без изменений. */
const fs = require('fs'); const J = JSON.parse(fs.readFileSync('/tmp/claude-0/s/340590105700/scratchpad/c23/score.json', 'utf8')); const T0 = J.t[0]; const W = new WeakMap();
function get(X, k) { let m = W.get(X); if (!m) W.set(X, (m = {})); if (!m[k]) m[k] = Float64Array.from(X.t, (t) => { const v = J[k][Math.round(t) - T0]; return v == null ? NaN : v; }); return m[k]; }
/* g(X, j, семья, ctx) → множитель доли покупки из резерва (buy/rev/…) или продажи; bz(X, j) → доля резерва, которую докупить сегодня (подтверждение) */
function wrap(F, g, bz) { const A0 = F.c7_act, E0 = F.extra; const o = { ...F };
  if (g) o.c7_act = (ctx) => { const a = A0(ctx); if (a === 1 || (a > 0 && a < 1)) return a; const m = g(ctx.X, ctx.j, ctx.r.f, ctx); return m === 1 ? a : a > 1 ? 1 + (a - 1) * m : a * m; };
  if (bz) o.extra = (ctx) => { const e = E0 ? E0(ctx) : 0, b = bz(ctx.X, ctx.j); return b > 0 ? Math.min(1, (e || 0) + b) : e; };
  return o; }
module.exports = { get, wrap, J };
