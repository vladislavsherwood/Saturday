/* c22: свои признаки на дне монеты (по прошлому, считаются лениво и кэшируются на ряд X; работают и для LIT). */
const W = new WeakMap();
const T = (s) => Math.round(Date.parse(s) / 864e5);
const HALV = ['2012-11-28', '2016-07-09', '2020-05-11', '2024-04-20', '2028-04-15'].map(T); // даты халвингов (следующий известен заранее с точностью до недель)
function sma(a, w) { const o = new Float64Array(a.length).fill(NaN); let s = 0, m = 0; for (let i = 0; i < a.length; i++) { if (isFinite(a[i])) { s += a[i]; m++; } if (i >= w && isFinite(a[i - w])) { s -= a[i - w]; m--; } if (i >= w - 1 && m === w) o[i] = s / w; } return o; }
const F = {
  // BTC: к SMA200 и наклон SMA200 за 30 дн (%)
  bs200: (X) => { const b = X.ind.btcp, m = sma(b, 200); return Float64Array.from(b, (x, i) => x / m[i]); },
  bsl30: (X) => { const m = sma(X.ind.btcp, 200); return Float64Array.from(m, (x, i) => (i >= 30 ? (x / m[i - 30] - 1) * 100 : NaN)); },
  // режим: 1 бык (BTC > SMA200 и SMA200 растёт), −1 медведь (ниже и падает), 0 — иначе
  reg: (X) => { const a = get(X, 'bs200'), s = get(X, 'bsl30'); return Float64Array.from(a, (x, i) => (!isFinite(x) || !isFinite(s[i]) ? 0 : x > 1 && s[i] > 0 ? 1 : x < 1 && s[i] < 0 ? -1 : 0)); },
  // дней с последнего халвинга
  halv: (X) => Float64Array.from(X.ind.t, (t) => { let h = -1; for (const x of HALV) if (x <= t) h = x; return h < 0 ? NaN : t - h; }),
  b7: (X) => { const b = X.ind.btcp; return Float64Array.from(b, (x, i) => (i >= 7 ? x / b[i - 7] - 1 : NaN)); },
  c7: (X) => { const c = X.c; return Float64Array.from(c, (x, i) => (i >= 7 ? x / c[i - 7] - 1 : NaN)); },
};
function get(X, k) { let m = W.get(X); if (!m) W.set(X, (m = {})); if (!m[k]) m[k] = F[k](X); return m[k]; }
module.exports = { get, HALV, T, sma };
// дней с последнего максимума BTC (по закрытиям btcp с начала ряда монеты; у молодых монет — с её первого дня: берём ряд BTC-страницы по дате)
F.bathd = (X) => { const BT = require('./c22_ind.js').btc(); const o = new Float64Array(X.n).fill(NaN); for (let i = 0; i < X.n; i++) { const v = BT.get(X.ind.t[i]); if (v != null) o[i] = v; } return o; };
let BTCD = null;
module.exports.btc = () => { if (BTCD) return BTCD; const L = require('./r4_lib.js'); let X = null; for (const g in L.G) for (const Y of L.G[g]) if (Y.name === 'BTC') X = X || Y; const m = new Map(); let mx = 0, at = 0; for (let i = 0; i < X.n; i++) { if (X.c[i] >= mx) { mx = X.c[i]; at = X.ind.t[i]; } m.set(X.ind.t[i], X.ind.t[i] - at); } return (BTCD = m); };
