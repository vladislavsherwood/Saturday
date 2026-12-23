/* c25: признаки плеча / ликвидаций на дне монеты X (scratchpad/c25/feat.json, c25_feat.py): get(X, имя) → Float64Array (NaN — нет ряда). put(имя) → X.ind['c25_' + имя] у всех монет (для правил).
   Плацебо: setPlacebo('shift', seed) — каждый ряд монеты сдвинут по кругу внутри своего отрезка (все признаки монеты вместе, сдвиг ≥ 90 дн); 'perm' — ряд взят у другой монеты с рядом (день тот же). */
const fs = require('fs'), Q = require('./c25_lib.js'); let J = null, W = new WeakMap(), PL = null;
const load = () => J || (J = JSON.parse(fs.readFileSync(process.env.C25_FEAT || Q.D + 'feat.json', 'utf8')));
function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
function setPlacebo(kind, seed) { PL = kind ? { kind, seed, m: new Map() } : null; W = new WeakMap(); }
function rawOf(n, k) { const F = load().f[k]; if (!F) throw new Error('нет признака ' + k); if (!PL) return F[n];
  if (PL.kind === 'perm') { if (!PL.m.size) { const a = Object.keys(load().f.odd30).sort(), b = [...a], r = rng(PL.seed); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } a.forEach((x, i) => PL.m.set(x, b[i])); } const a = F[n]; if (!a) return a; const b = F[PL.m.get(n)]; return b ? a.map((v, i) => (v == null ? null : b[i])) : a; }
  const a = F[n]; if (!a) return a; const base = load().f.odd30[n] || a; let i0 = base.findIndex((v) => v != null), i1 = base.length - 1; while (i1 > i0 && base[i1] == null) i1--; const len = i1 - i0 + 1; if (i0 < 0 || len < 200) return a; const s = 90 + Math.floor(rng(PL.seed * 1000 + (hash('all') % 997))() * (len - 180)); const o = a.slice(); for (let i = 0; i < len; i++) o[i0 + ((i + s) % len)] = a[i0 + i]; return o; }
function get(X, k) { const Y = X.full || X; let m = W.get(Y); if (!m) W.set(Y, (m = {})); if (!m[k]) { const t0 = load().t0, a = rawOf(Y.name, k); m[k] = a ? Float64Array.from(Y.t, (t) => { const v = a[Math.round(t) - t0]; return v == null ? NaN : v; }) : new Float64Array(Y.n).fill(NaN); } return m[k]; }
function put(k) { for (const X of Q.ALLX) X.ind['c25_' + k] = get(X, k); return 'c25_' + k; }
module.exports = { get, put, setPlacebo, names: () => Object.keys(load().f), has: (n) => !!load().f.odd30[n] };
let MK = null, MS = 0; const WM = new WeakMap();
// рыночные ряды (c25_mkt.py): mkt(X, имя); плацебо — сдвиг по кругу на MS дней
module.exports.mktShift = (s) => { MS = s; };
module.exports.mkt = (X, k) => { if (!MK) MK = JSON.parse(fs.readFileSync(Q.D + 'mkt.json', 'utf8')); const Y = X.full || X; let m = WM.get(Y); if (!m) WM.set(Y, (m = {})); const id = k + '|' + MS; if (!m[id]) { const a = MK.f[k]; if (!a) throw new Error('нет ряда ' + k); let i0 = a.findIndex((v) => v != null); const n = a.length - i0; m[id] = Float64Array.from(Y.t, (t) => { let i = Math.round(t) - MK.t0; if (i < i0) return NaN; if (MS) i = i0 + ((i - i0 + MS) % n); const v = a[i]; return v == null ? NaN : v; }); } return m[id]; };
