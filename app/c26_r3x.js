/* c26: правка исходных рядов с пересчётом производных (для кругов 3, 3б): edit(X, { othd: fn(v, день, j, ряд), … }) → индикаторы; noise(seed, sd, rho) — шум по дням. */
const Q = require('./c26_lib.js'); const { rng } = Q; const T0 = Q.T('2009-01-01'), NT = 6700;
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
function noise(seed, sd, rho = 0.7) { const r = rng(seed), a = new Float64Array(NT); let e = 0; for (let i = 0; i < NT; i++) { e = rho * e + Math.sqrt(1 - rho * rho) * gauss(r); a[i] = sd * e; } return a; }
const mmax = (u, w) => { const n = u.length, a = new Float64Array(n); for (let i = 0; i < n; i++) { let m = -Infinity; for (let k = Math.max(0, i - w + 1); k <= i; k++) if (u[k] > m) m = u[k]; a[i] = u[i] / m; } return a; };
const mmin = (u, w) => { const n = u.length, a = new Float64Array(n); for (let i = 0; i < n; i++) { if (i < w - 1) { a[i] = NaN; continue; } let m = Infinity; for (let k = i - w + 1; k <= i; k++) { if (isNaN(u[k])) { m = NaN; break; } if (u[k] < m) m = u[k]; } a[i] = m; } return a; };
// правки рядов: o = { othd: fn(v, t, j, a), … }; производные пересчитываются
function edit(X, o) { const I = Object.assign(Object.create(null), X.ind), n = X.n, t = X.t; const ap = (k, f) => { const s = X.ind[k], a = new Float64Array(n); for (let j = 0; j < n; j++) a[j] = f(s[j], t[j] - T0, j, s); I[k] = a; };
  if (o.othd) { ap('othd', o.othd); const e = Float64Array.from(I.othd, (v, j) => v - X.ind.othd[j]); I.oth90 = Float64Array.from(X.ind.oth90, (v, j) => v + (isFinite(e[j]) ? e[j] : 0) - (j >= 90 && isFinite(e[j - 90]) ? e[j - 90] : 0)); }
  if (o.usdtR) { ap('usdt', o.usdtR); ap('usdtd', o.usdtR); } if (o.usdtdL) ap('usdtd', o.usdtdL); if (o.usdtR) I.upk10 = mmax(I.usdt, 10);
  if (o.fng) ap('fng', o.fng); if (o.oi) { ap('oidd30', o.oi); I.oimin20 = mmin(I.oidd30, 20); } if (o.lsr) { ap('lsr', o.lsr); I.lsrmin20 = mmin(I.lsr, 20); } if (o.btcr) ap('btcr30', o.btcr); if (o.fund) ap('fund30', o.fund); if (o.mvrv) ap('mvrv', o.mvrv); return I; }
module.exports = { edit, noise, NT, T0 };
