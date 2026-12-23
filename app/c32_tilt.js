/* c32: перекос денег между монетами в портфеле. run2(coins, {t0, lag, tilt, mode}) — монеты по дням вместе (шаг c28_lib.Acc), сумма взносов дня та же.
   tilt(k, t, live) → вес монеты k (1 — нейтрально); mode 'w' — взнос, 'wb' — ещё и доля покупок из резерва (сумма покупок дня та же, насколько хватает резерва монет). */
const Z = require('./c32_lib.js'); const { Acc, decOf, at0, strength, ranks, rng, T, cutN } = Z;
function pctn(v) { const ix = []; v.forEach((x, k) => { if (isFinite(x)) ix.push(k); }); const o = v.map(() => NaN); if (ix.length < 3) return o; ix.sort((a, b) => v[a] - v[b]); ix.forEach((k, s) => (o[k] = s / (ix.length - 1) - 0.5)); return o; }
const SC = new Map(); const st = (X, i, W) => { let m = SC.get(X); if (!m) SC.set(X, (m = new Map())); const k = i * 1000 + W; let v = m.get(k); if (v === undefined) m.set(k, (v = i >= W ? strength(X, i, W) : null)); return v; };
const GR = { D: ['d1', 'd2', 'd3', 'd4'], R: ['r1', 'r2', 'r3', 'r4'], I: ['i1', 'i2', 'i4'] }; // i3 внутри портфеля из 14 монет не считаю: групп по 3–5 монет мало
// ранг монет портфеля (−0,5…0,5) на день t; what: D R I | beta | calm | rnd<seed>
const seed = new Map();
function rankAt(what, coins, live, t, W = 180) {
  const g = Math.floor(t / 30) * 30, L = coins.map(({ X }, k) => { if (!live[k]) return null; const i = X.t[X.n - 1] - X.t[0] === X.n - 1 ? g - 2 - X.t[0] : at0(X, g - 2); return i >= W ? st(X, i, W) : null; });
  if (what === 'beta') return pctn(L.map((x) => (x ? x.be : NaN))); if (what === 'calm') return pctn(L.map((x) => (x ? -x.sr : NaN)));
  if (what.startsWith('rnd')) { const b = Math.floor((g + 37 * +what.slice(3)) / 180); return pctn(L.map((x, k) => (x ? rng(b * 7919 + 104729 * +what.slice(3) + (coins[k].X.id ? 0 : 0) + 31 * k)() : NaN))); }
  if (what.startsWith('gr')) { const sd = +what.slice(2); return pctn(L.map((x, k) => { if (!x) return NaN; const id = coins[k].X.id, b = Math.floor((g + ((id * 53 + sd * 17) % 180)) / 180); return rng(id * 7919 + b * 104729 + sd * 15485863)(); })); } // общее плацебо: число закреплено за монетой
  if (what.startsWith('ge')) { const L0 = rankAt('gr' + what.slice(2), coins, live, t, W); return pctn(L0.map((x, k) => (coins[k].X.id === 1027 ? NaN : x))); }
  if (/^r[1-4]$/.test(what)) return pctn(L.map((x) => (x ? x[what] : NaN)));
  if (what === 'Re') { const L2 = L.map((x, k) => (coins[k].X.id === 1027 || coins[k].X.name === 'ETH' ? null : x)); const R = GR.R.map((m) => pctn(L2.map((x) => (x ? x[m] : NaN)))); return pctn(L2.map((x, k) => (x ? Z.avgN(R.map((r) => r[k])) : NaN))); }
  if (what.length === 2 && what[1] === 'n') { const y = rankAt(what[0], coins, live, t, W), a = pctn(L.map((x) => (x ? x.be : NaN))), b = pctn(L.map((x) => (x ? x.sr : NaN))); const ix = y.map((_, k) => k).filter((k) => isFinite(y[k]) && isFinite(a[k])); if (ix.length < 5) return y.map(() => NaN); let aa = 0, bb = 0, ab = 0, ay = 0, by = 0; for (const k of ix) { aa += a[k] * a[k]; bb += b[k] * b[k]; ab += a[k] * b[k]; ay += a[k] * y[k]; by += b[k] * y[k]; } const d = aa * bb - ab * ab; if (Math.abs(d) < 1e-6) return y.map(() => NaN); const p = (ay * bb - by * ab) / d, q = (by * aa - ay * ab) / d; return pctn(y.map((v, k) => (isFinite(v) ? v - p * a[k] - q * b[k] : NaN))); }
  const R = GR[what].map((m) => pctn(L.map((x) => (x ? x[m] : NaN)))); return pctn(L.map((x, k) => (x ? Z.avgN(R.map((r) => r[k])) : NaN)));
}
function run2(coins, { t0, lag = 0, what = null, mode = 'w', K = 2, W = 180, rk = null } = {}) {
  const n = coins.length, S = coins.map(({ X, w, from }) => { const a = at0(X, from > t0 ? from : t0); return a < X.n ? new Acc(X, decOf(X), a, X.n, lag, w) : null; }); let ts = Infinity, te = -Infinity; for (const s of S) if (s) { ts = Math.min(ts, s.X.t[s.i]); te = Math.max(te, s.X.t[s.b - 1]); }
  const N = te - ts + 1, r = new Float64Array(N), u = new Float64Array(N), top = new Float64Array(N), e = new Float64Array(N), live = new Uint8Array(n), f = new Float64Array(n).fill(1); let Vp = 0, gd = -1, nl = -1, inv = 0;
  for (let t = ts, m = 0; t <= te; t++, m++) {
    let L = 0; for (let k = 0; k < n; k++) { const s = S[k]; live[k] = s && s.i < s.b && s.X.t[s.i] === t ? 1 : 0; L += live[k]; }
    if (what && (Math.floor(t / 30) !== gd || L !== nl)) { gd = Math.floor(t / 30); nl = L; const R = (rk || rankAt)(what, coins, live, t, W); for (let k = 0; k < n; k++) f[k] = isFinite(R[k]) ? Math.pow(K, 2 * R[k]) : 1; }
    let sw = 0, sf = 0; for (let k = 0; k < n; k++) if (live[k]) { sw += coins[k].w; sf += coins[k].w * f[k]; } let gz = 1;
    if (what && mode === 'wb') { let a = 0, plan = []; for (let k = 0; k < n; k++) if (live[k]) { const s = S[k], j = s.i - 1 - lag, x = j >= 0 ? s.R.a[j] : 1; if (x > 1) { a += (x - 1) * s.cash; plan.push([k, x - 1, s.cash]); } } if (a > 0) { const q = (z) => plan.reduce((v, [k, x, c]) => v + Math.min(1, x * f[k] * z) * c, 0); let lo = 0, hi = 64; for (let i = 0; i < 30; i++) { const z = (lo + hi) / 2; if (q(z) < a) lo = z; else hi = z; } gz = (lo + hi) / 2; } }
    let V = 0, H = 0, c = 0, mx = 0; for (let k = 0; k < n; k++) { const s = S[k]; if (!s) continue; if (live[k]) { s.w = (coins[k].w * f[k] * sw) / sf; c += s.w; const j = s.i - 1 - lag; if (what && mode === 'wb' && j >= 0 && s.R.a[j] > 1) { const o = s.R.a[j]; s.R.a[j] = 1 + Math.min(1, (o - 1) * f[k] * gz); s.step(); s.R.a[j] = o; } else s.step(); } const h = s.units * s.p; H += h; V += h + s.cash; mx = Math.max(mx, h); }
    r[m] = Vp > 0 ? (V - c) / Vp - 1 : 0; u[m] = c; inv += c; top[m] = mx / V; e[m] = H / V; Vp = V;
  }
  return { val: Vp, inv, r, u, top, e, ts, N, S };
}
module.exports = { ...Z, run2, rankAt, pctn, SC };
