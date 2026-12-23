/* c31: гибкая сумма сделки (research/c31_journal.md). Решения (какой сигнал в какой день) — c26_lib.dec без изменений, меняется только доля.
   vr — вариант: { p: 'B'|'V'|'F'|'T'|'W'|'O'|'A', f:{m,s,A}, g:{G,c,s,T,A}, h:{k,L,A}, v:{V,r}, k:{kap,bud}, tw:N, ev:N, tail:{K,f}, lam } (все поля необязательные).
   comp(X, vr, seed) → решения с новыми долями; seed > 0 — плацебо (сила, день, изменение — из другого эпизода). sim — счёт c26 + остаток, бюджет, взнос, обороты; без новых полей = c26 (c31_r0.js). */
const Q = require('./c26_lib.js'); const fs = require('fs'); const { UNIQ, USER, SF, T, cutN, at0, rng, P0, L, q } = Q;
const D = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c31/'; fs.mkdirSync(D, { recursive: true });
const FEE = 0.001, W_ = 1 - FEE, r6 = (x) => Math.round(x * 1e6) / 1e6;
const BX = USER.map((u) => u.X).sort((a, b) => b.n - a.n)[0]; // BTC — рыночный календарь
const GR = new Int8Array(23); for (let k = 0; k <= 8; k++) GR[k] = 1; GR[13] = GR[17] = 2; GR[11] = GR[12] = 3; for (const k of [14, 15, 16, 18, 19, 20, 21, 22]) GR[k] = 4; // 1 Б, 2 Р, 3 С, 4 В
const PARTS = { B: [1], V: [2], F: [3], T: [4], A: [1, 2, 3, 4], W: [], O: [] };
const MEAS = ['own', 'fng', 'usdt', 'oi', 'alt', 'btcd', 'dd', 'fund', 'mvrv', 'cnt', 'shock', 'mix'];
// ---------- место среди прошлых дней (без будущего): pct(v, mask, min) ----------
function pct(v, mask, min) { const n = v.length, z = new Float32Array(n).fill(0.5), s = []; for (let j = 0; j < n; j++) { const x = v[j]; if (!isFinite(x)) continue; let lo = 0, hi = s.length; while (lo < hi) { const m = (lo + hi) >> 1; if (s[m] < x) lo = m + 1; else hi = m; } if (s.length >= min) { let h2 = lo; let hh = s.length, l2 = lo; while (l2 < hh) { const m = (l2 + hh) >> 1; if (s[m] <= x) l2 = m + 1; else hh = m; } h2 = l2; z[j] = (lo + h2) / 2 / s.length; } if (!mask || mask(j)) s.splice(lo, 0, x); } return z; }
const neg = (a) => Float64Array.from(a, (x) => -x);
const RB = new Map(); const base = (X) => { let r = RB.get(X); if (!r) RB.set(X, (r = Q.dec(X, P0))); return r; };
// показатель «своего» правила
const ownV = (I, k, j) => (k === 0 ? -I.fng[j] : k === 1 ? -I.oimin20[j] : k === 2 ? -I.oidd30[j] : k >= 3 && k <= 8 ? I.usdt[j] : k === 13 ? I.btcr30[j] : k === 17 ? -I.ago_qt[j] : k === 11 || k === 12 ? -I.fng[j] : k === 14 ? I.fund30[j] : k === 15 || k === 16 ? I.oth90[j] : k >= 18 && k <= 20 ? I.up90[j] : k === 21 ? I.fng[j] : -I.usdt[j]);
const ownG = (k) => (k === 0 ? 0 : k === 1 ? 1 : k === 2 ? 2 : k <= 8 ? 3 : k === 11 || k === 12 ? 4 : k === 15 || k === 16 ? 5 : k >= 18 && k <= 20 ? 6 : k + 10);
function ownP(I, qq, n) { const S = {}, z = new Float32Array(n).fill(0.5); for (let j = 0; j < n; j++) { const k = qq[j]; if (k < 0 || !GR[k]) continue; const g = ownG(k), s = S[g] || (S[g] = []), x = ownV(I, k, j); if (!isFinite(x)) continue; let c = 0; for (const y of s) c += y < x ? 1 : y === x ? 0.5 : 0; if (s.length >= 20) z[j] = c / s.length; s.push(x); } return z; }
const cntB = (I, j) => { const t = Q.TH0, f = I.fng[j], u = I.usdt[j], oi = I.oidd30[j], pan = u > t.usdt && I.othd[j] < t.othd, f40 = f < 40 && I.usdtd[j] < t.usdtd, o8 = oi < -8, uS = u > t.usdtS; return (f < 10) + (oi < -28) + (I.dly20_100f[j] > 0.5) + pan + (pan && f40) + (pan && o8) + (pan && o8 && uS) + (pan && f40 && o8) + (pan && f40 && o8 && uS); };
const cntF = (I, j) => (I.fng[j] < 40) + (I.fng[j] < 25) + (I.oidd30[j] < -8) + (I.usdt[j] > 1) + (I.btcr30[j] < -10);
const cntT = (I, j) => (I.btcath2[j] < 10 && I.oth90[j] > 1.5) + (I.btcath[j] < 15 && I.oth90[j] > 1) + (I.fund30[j] > 2) + (I.up90[j] > 250) + (I.fng[j] > 65) + (I.usdt[j] < 0.9);
// рыночные меры на календаре BTC (один раз)
const BI = new Map(Array.from(BX.t, (t, i) => [t, i])); let MK = null;
function mkt() { if (MK) return MK; const I = BX.ind, n = BX.n, a = (v) => pct(v, null, 200); const z = { fng: a(neg(I.fng)), usdt: a(I.usdt), oi: a(neg(I.oidd30)), alt: a(neg(I.othd)), btcd: a(I.btcath), fund: a(neg(I.fund30)), mvrv: a(neg(I.mvrv)) }; const R = base(BX);
  const c = Float64Array.from({ length: n }, (_, j) => { const g = R.q[j] >= 0 ? GR[R.q[j]] : 0; return g === 1 || g === 2 ? cntB(I, j) : g === 3 ? cntF(I, j) : g === 4 ? cntT(I, j) : NaN; }); z.cnt = new Float32Array(n).fill(0.5); for (const gs of [[1, 2], [3], [4]]) { const mk = (j) => R.q[j] >= 0 && gs.includes(GR[R.q[j]]), p = pct(Float64Array.from(c, (x, j) => (mk(j) ? x : NaN)), null, 20); for (let j = 0; j < n; j++) if (mk(j)) z.cnt[j] = p[j]; }
  return (MK = { z, own: ownP(I, R.q, n), q: R.q }); }
// ---------- признаки монеты ----------
const GAPS = [3, 10, 30], FE = new Map();
function days(qq, n, gs) { const o = {}; for (const G of GAPS) { const act = new Int16Array(n), cal = new Int16Array(n), ep = new Int32Array(n).fill(-1); let last = -1e9, st = 0, d = 0, id = -1; for (let j = 0; j < n; j++) { const g = qq[j] >= 0 ? GR[qq[j]] : 0; if (!gs.includes(g)) continue; if (j - last > G) { st = j; d = 0; id++; } d++; last = j; act[j] = d; cal[j] = j - st + 1; ep[j] = id; } o[G] = { act, cal, ep }; } return o; }
function feat(X) {
  let F = FE.get(X); if (F) return F; const n = X.n, I = X.ind, R = base(X), M = mkt(), bi = new Int32Array(n); for (let j = 0; j < n; j++) { const i = BI.get(X.t[j]); bi[j] = i == null ? -1 : i; }
  const g = new Int8Array(n); for (let j = 0; j < n; j++) g[j] = R.q[j] >= 0 ? GR[R.q[j]] : 0; const list = [1, 2, 3, 4].map((k) => { const a = []; for (let j = 0; j < n; j++) if (g[j] === k) a.push(j); return Int32Array.from(a); });
  const z = {}; for (const m of ['fng', 'usdt', 'oi', 'alt', 'btcd', 'fund', 'mvrv', 'cnt']) { const s = M.z[m], a = new Float32Array(n); for (let j = 0; j < n; j++) a[j] = bi[j] < 0 ? 0.5 : s[bi[j]]; z[m] = a; }
  const c = X.c, ddv = new Float64Array(n); let mx = 0; for (let j = 0; j < n; j++) { mx = Math.max(mx, c[j]); ddv[j] = 1 - c[j] / mx; } z.dd = pct(ddv, null, 120);
  const s30 = new Float64Array(n).fill(NaN); for (let j = 20; j < n; j++) { let s = 0, s2 = 0, k = 0; for (let i = Math.max(1, j - 29); i <= j; i++) { const r = Math.log(c[i] / c[i - 1]); s += r; s2 += r * r; k++; } s30[j] = Math.sqrt(Math.max(1e-8, s2 / k - (s / k) ** 2)); }
  const sh = new Float64Array(n).fill(NaN); for (let j = 20; j < n; j++) sh[j] = -Math.log(c[j] / c[j - 7]) / (s30[j] * Math.sqrt(7)); z.shock = pct(sh, null, 60);
  z.mix = new Float32Array(n); for (let j = 0; j < n; j++) z.mix[j] = (z.fng[j] + z.usdt[j] + z.oi[j] + z.btcd[j] + z.dd[j]) / 5;
  // «своё» правило: рыночные правила — по истории BTC, памп / альтсезон / возврат — по своей
  const oc = ownP(I, R.q, n); z.own = new Float32Array(n).fill(0.5); for (let j = 0; j < n; j++) { const k = R.q[j]; if (k < 0 || !g[j]) continue; const b = bi[j]; if ((k >= 17 && k <= 21) || b < 0) z.own[j] = oc[j]; else if (M.q[b] === k) z.own[j] = M.own[b]; else { let s = 0, m = 0; const x = ownV(I, k, j); for (let i = 0; i < b; i++) if (M.q[i] >= 0 && ownG(M.q[i]) === ownG(k)) { const y = ownV(BX.ind, M.q[i], i); if (isFinite(y)) { m++; s += y < x ? 1 : y === x ? 0.5 : 0; } } z.own[j] = m >= 20 && isFinite(x) ? s / m : 0.5; } }
  const dg = { 1: days(R.q, n, [1]), 2: days(R.q, n, [2]), 3: days(R.q, n, [3]), 4: days(R.q, n, [4]) };
  // изменение внутри эпизода (перерыв 10): цена к средней цене прошлых дней эпизода, новый минимум, сила к пику эпизода (по mix)
  const px = new Float32Array(n), low = new Float32Array(n), peak = new Float32Array(n); for (const k of [1, 2, 3, 4]) { let id = -1, s = 0, m = 0, mn = 0, pk = 0; for (const j of list[k - 1]) { const e = dg[k][10].ep[j]; const zz = z.mix[j]; if (e !== id) { id = e; s = 0; m = 0; mn = Infinity; pk = -1; } const sg = isFinite(s30[j]) ? s30[j] * Math.sqrt(10) : 0.15; px[j] = m ? -Math.tanh(Math.log(c[j] / (s / m)) / sg) : 0; low[j] = m ? (c[j] <= mn ? 1 : -1) : 0; pk = Math.max(pk, zz); peak[j] = 1 - 2 * Math.min(1, (pk - zz) / 0.15); s += c[j]; m++; mn = Math.min(mn, c[j]); } }
  const vol = new Float32Array(n), vref = new Float32Array(n); { const srt = []; for (let j = 0; j < n; j++) { const v = I.hvv[j] > 0 ? I.hvv[j] : isFinite(s30[j]) ? s30[j] * Math.sqrt(365) * 100 : NaN; vol[j] = v; vref[j] = srt.length > 120 ? srt[srt.length >> 1] : v; if (isFinite(v)) { let lo = 0, hi = srt.length; while (lo < hi) { const m = (lo + hi) >> 1; if (srt[m] < v) lo = m + 1; else hi = m; } srt.splice(lo, 0, v); } } }
  F = { n, R, g, list, z, dg, px, low, peak, vol, vref, bi, s30 }; FE.set(X, F); return F;
}
// ---------- плацебо: день → день другого эпизода того же вида (эпизоды BTC, одни на все монеты) ----------
const PM = new Map(); let EB = null;
function donors(seed) { if (PM.has(seed)) return PM.get(seed); const FB = feat(BX); if (!EB) EB = [1, 2, 3, 4].map((k) => { const e = []; for (const j of FB.list[k - 1]) { const id = FB.dg[k][10].ep[j]; (e[id] = e[id] || []).push(j); } return e; }); const r = rng(7000 + seed), n = BX.n, mp = new Int32Array(n).fill(-1);
  EB.forEach((E) => { const m = E.length, pm = E.map((_, i) => i); for (let i = m - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [pm[i], pm[k]] = [pm[k], pm[i]]; } for (let i = 0; i < m; i++) if (pm[i] === i && m > 1) { const k = (i + 1) % m; [pm[i], pm[k]] = [pm[k], pm[i]]; } E.forEach((dd, i) => { const dn = E[pm[i]], off = Math.floor(r() * dn.length); dd.forEach((j, x) => { mp[j] = dn[(off + x) % dn.length]; }); }); });
  const o = { mp, sh: 300 + Math.floor(r() * (n - 900)), h: Math.floor(r() * 1e6) }; PM.set(seed, o); if (PM.size > 400) PM.delete(PM.keys().next().value); return o; }
const PC = new Map(); // seed → Map(X → { jb: день BTC, jc: день монеты })
function remap(X, seed) { let m = PC.get(seed); if (!m) { m = new Map(); PC.set(seed, m); if (PC.size > 3) PC.delete(PC.keys().next().value); } let o = m.get(X); if (o) return o; const F = feat(X), dn = donors(seed), n = F.n, jb = new Int32Array(n).fill(-1), jc = new Int32Array(n), t0 = X.t[0]; const FB = feat(BX);
  for (let j = 0; j < n; j++) { const k = F.g[j], b = F.bi[j]; if (!k) { const s = 60 + (j + dn.sh) % Math.max(1, n - 60); jc[j] = Math.min(n - 1, s); const lo = 1000; jb[j] = b < 0 ? -1 : lo + ((b + dn.sh) % (BX.n - lo)); continue; } let x = b >= 0 ? dn.mp[b] : -1; const l = F.list[k - 1]; if (x < 0 || FB.g[x] !== k) { const E = FB.list[k - 1]; x = E.length ? E[(b * 7919 + dn.h) % E.length] : -1; } jb[j] = x; const jj = x >= 0 ? BX.t[x] - t0 : -1; jc[j] = jj >= 0 && jj < n && X.t[jj] === BX.t[x] && F.g[jj] === k ? jj : l[(j * 7919 + dn.h) % l.length]; }
  o = { jb, jc }; m.set(X, o); return o; }
// ---------- формы ----------
const PH = { lin: (y) => y, root: (y) => Math.sign(y) * Math.sqrt(Math.abs(y)), step: (y) => (y > 1 / 3 ? 1 : y < -1 / 3 ? -1 : 0), sig: (y) => Math.tanh(3 * y) / Math.tanh(3), hi: (y) => Math.max(0, y), lo: (y) => Math.min(0, y) };
const GF = { up: (d, T_) => 2 * Math.min(1, (d - 1) / T_) - 1, hump: (d, T_) => 1 - 2 * Math.min(1, Math.abs(Math.log(d / T_)) / Math.log(4)), cut: (d, T_) => (d <= T_ ? -1 : 1) };
const LD = [3, 5, 7, 10, 14];
const COIN = { dd: 1, shock: 1, own: 1, mix: 1 };
const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
/* решения с новыми долями; P — кто продаёт/покупает (группы части) */
function comp(X, vr, seed = 0, out = null) {
  if (Array.isArray(vr)) { const F = feat(X), res = { a: F.R.a.slice(), q: F.R.q, fl: F.R.fl, P: P0, g: F.g }; for (const v of vr) { const r = comp(X, v, seed); if (r.a !== F.R.a) for (let j = 0; j < F.n; j++) if (r.a[j] !== F.R.a[j]) res.a[j] = r.a[j]; if (r.mw) res.mw = res.mw ? res.mw.map((x, j) => x * r.mw[j]) : r.mw; if (r.md) res.md = r.md; if (r.ks) { res.ks = r.ks; res.kap = r.kap; res.bud = r.bud; res.dg = r.dg; } } return res; }
  const F = feat(X), R = F.R, n = F.n; const gs = PARTS[vr.p], RM = seed ? remap(X, seed) : null, FB = seed ? feat(BX) : null;
  const res = { a: R.a, q: R.q, fl: R.fl, P: P0, g: F.g }; const { f, g, h, v } = vr, lam = vr.lam || 1;
  const zz = f ? F.z[f.m] : null, pf = f ? PH[f.s] : null;
  const lz = (j, k) => { let z; if (!RM) z = zz[j]; else if (COIN[f.m]) z = zz[RM.jc[j]]; else z = RM.jb[j] < 0 ? 0.5 : feat(BX).z[f.m][RM.jb[j]]; let y = 2 * z - 1; if (k === 4 && f.m !== 'own' && f.m !== 'cnt') y = -y; return f.A * pf(y); };
  const mz = h && h.k[0] === 'd' ? F.z[h.m || (f && f.m !== 'own' && f.m !== 'cnt' ? f.m : 'mix')] : null;
  const lh = (j, k) => { const jj = RM ? RM.jc[j] : j; let x; if (h.k === 'dzm') { x = 0; const Ls = h.Ls || LD; for (const L of Ls) x += Math.tanh((mz[jj] - mz[Math.max(0, jj - L)]) / (h.sc || 0.15)) / Ls.length; if (h.f) x = PH[h.f](x); if (k === 4) x = -x; } else if (h.k === 'dz') { x = Math.tanh((mz[jj] - mz[Math.max(0, jj - h.L)]) / 0.15); if (k === 4) x = -x; } else x = F[h.k][jj]; return h.A * x; };
  const lv = (j) => { const jj = RM ? RM.jc[j] : j, vv = F.vol[jj], rf = v.r === 'own' ? F.vref[jj] : 90; return isFinite(vv) && isFinite(rf) && vv > 0 ? v.V * cl(Math.log(rf / vv), -1.0986, 1.0986) : 0; };
  if (vr.p === 'W' || vr.p === 'O') { if (f || h || v || lam !== 1) { const m = new Float64Array(n); for (let j = 0; j < n; j++) { let s = 0; if (f) s += lz(j, 0); if (h && h.k[0] === 'd') s += lh(j, 0); if (v) s += lv(j); m[j] = cl(Math.exp(s), 0.1, 5) * lam; } if (vr.p === 'W') res.mw = m; else res.md = m; } return res; }
  const a = R.a.slice(); res.a = a;
  for (const k of gs) { const l = F.list[k - 1], dt = F.dg[k][g ? g.G : 10], dp = seed ? FB.dg[k][g ? g.G : 10] : null; const dd = (j, c) => (RM ? (RM.jb[j] < 0 ? 1 : Math.max(1, dp[c][RM.jb[j]])) : dt[c][j]);
    for (let i = 0; i < l.length; i++) { const j = l[i], x = R.a[j], sell = x < 0; let s = sell ? -x : x - 1; if (!(s > 0)) continue; const cap = Math.max(1, s); let e = 0; if (f) e += lz(j, k); if (g) e += g.A * GF[g.s](dd(j, g.c), g.T); if (h) e += lh(j, k); if (v) e += lv(j); s *= cl(Math.exp(e), 0.1, 5) * lam;
      if (vr.tw) { const d = dd(j, 'act'); s = d <= vr.tw ? 1 / vr.tw : 0; } if (vr.ev) s = (dd(j, 'act') - 1) % vr.ev ? 0 : s * vr.ev;
      s = r6(Math.min(cap, s)); a[j] = sell ? (s > 0 ? -s : 1) : 1 + s; } }
  if (vr.tail) { const { K, f: tf } = vr.tail; for (const k of gs) { const l = F.list[k - 1]; for (let i = 0; i < l.length; i++) { const j = l[i], nx = i + 1 < l.length ? l[i + 1] : 1e9; const s = Math.abs(a[j] < 0 ? a[j] : a[j] - 1) * tf; for (let d = 1; d <= K && j + d < n && j + d < nx; d++) if (R.q[j + d] < 0) a[j + d] = R.a[j] < 0 ? -r6(Math.min(1, s)) : 1 + r6(Math.min(1, s)); } } res.fl = R.fl; }
  if (vr.k || vr.tw) { res.kap = vr.tw ? 1 : vr.k.kap || 0; res.bud = vr.k && vr.k.bud ? vr.k.bud : Infinity; res.ks = gs; res.dg = F.dg; }
  return res;
}
// ---------- счёт ----------
const WA = [0, 1, 2].flatMap((w) => { const M = P0.mul, s = w ? M.wx : 1; return [r6(M.w1 * s), r6(M.w2 * s), r6(M.w3 * s)]; });
/* cuts — возрастающий список концов (b): лог(v / dca) на каждом; st — { t: Float64Array(8) обороты по группам (доли счёта), c: сумма доли резерва, d: дней } */
function sim(X, R, i0, b, lag, cuts = null, st = null, rec = null) {
  const c = X.c, l = X.l, tt = X.t, age = X.ind.age; let { a, fl, g, mw, md, Pi, Ps } = R; const M = P0.mul, th = P0.th; let kap = R.kap || 0, bud = R.bud || Infinity, ks = R.ks, dg = R.dg, pi = -1;
  let cash = 0, units = 0, du = 0, owed = 0, rl = 0, ep = -1, ci = 0; const out = cuts ? new Float64Array(cuts.length) : null;
  const E0 = [0, 0, 0, 0, 0], sp = [0, 0, 0, 0, 0], eid = [-1, -1, -1, -1, -1]; let kon = !!ks; const inK = [0, 0, 0, 0, 0]; if (kon) for (const k of ks) inK[k] = 1;
  const jjw = [NaN, NaN, NaN], ref = [0, 0, 0], am = new Float64Array(9), dn = new Uint8Array(9);
  for (let i = i0; i < b; i++) {
    const p = c[i], j = i - 1 - lag; du += W_ / p; const before = cash; cash += 1; let x = 1, F = 0, G = 0;
    if (j >= 0) { if (Pi && Pi[j] !== pi) { pi = Pi[j]; const r = Ps[pi]; ({ a, mw, md } = r); kap = r.kap || 0; bud = r.bud || Infinity; ks = r.ks; dg = r.dg; kon = !!ks; for (let k = 1; k < 5; k++) { inK[k] = 0; eid[k] = -1; } if (kon) for (const k of ks) inK[k] = 1; } x = a[j]; F = fl[j]; G = g[j]; if (F & 8 && ep !== j) { owed = 0; rl = 0; ep = j; } }
    const kk = kon && G && inK[G]; if (kk) { const e = dg[G][10].ep[j]; if (e !== eid[G]) { eid[G] = e; E0[G] = G < 3 ? before : units; sp[G] = 0; } }
    if (x < 0) { let u = -x * units; if (kk) { u = -x * ((1 - kap) * units + kap * E0[G]); u = Math.min(u, units, bud === Infinity ? Infinity : Math.max(0, bud * E0[G] - sp[G])); sp[G] += u; } if (u > 0) { const amt = u * p; if (st) st.t[G || 7] += amt / (units * p + cash); units -= u; cash += amt * W_; } }
    else if (x > 0) {
      let want, rel = 0, base = before; if (kk) { base = Math.min((1 - kap) * before + kap * E0[G], bud === Infinity ? Infinity : Math.max(0, bud * E0[G] - sp[G]) / Math.max(1e-9, x - 1)); }
      if (F & 1) { const share = x - 1, fr = F & 2 ? 0 : share; want = 1 + fr * base; owed = Math.min(before + 1 - want, owed + (share - fr) * base); }
      else want = x < 1 ? x : x === 1 ? (md && !G && j >= 0 ? md[j] : 1) : 1 + (x - 1) * base;
      if (owed > 0 && j >= 0) { if (F & 4) { rel = owed; owed = 0; } else if (F & 16) { rl = owed; rel = owed; owed = 0; } }
      if (rl) { const e = ((M.boost - 1) * rl) / Math.max(before, 1e-9); rl = 0; if (e > 0) rel += Math.min(1, e) * before; }
      const amt = Math.min(cash, want + rel); if (kk) sp[G] += Math.max(0, amt - 1); if (st) { if (G) st.t[G] += Math.max(0, amt - 1) / (units * p + cash); else st.t[6] += amt; } units += (amt * W_) / p; cash -= amt;
    }
    if (j >= 0 && age[j] > 60) { const t3 = tt[j] % 3; for (let w = 0; w < 3; w++) {
      const jj = j - (t3 + w >= 3 ? t3 + w - 3 : t3 + w), o = w * 3;
      if (jj !== jjw[w]) { const e = mw ? mw[jj > 0 ? jj : 0] : 1; jjw[w] = jj; ref[w] = c[jj > 0 ? jj : 0]; dn[o] = dn[o + 1] = dn[o + 2] = 0; if (mw) { const s = w ? M.wx : 1; am[o] = r6(M.w1 * s * e) * before; am[o + 1] = r6(M.w2 * s * e) * before; am[o + 2] = r6(M.w3 * s * e) * before; } else { am[o] = WA[o] * before; am[o + 1] = WA[o + 1] * before; am[o + 2] = WA[o + 2] * before; } }
      if (l[i] > ref[w] * 0.7500001) continue;
      for (let z = o; z < o + 3; z++) { if (dn[z]) continue; const lim = ref[w] * (1 - (z === o ? th.wk1 : z === o + 1 ? th.wk2 : th.wk3)); if (!(l[i] <= lim && cash > 0)) continue; const amt = Math.min(w ? Math.max(0, cash - owed) : cash, am[z]); if (!(amt > 0)) continue; if (st) st.t[5] += amt / (units * p + cash); units += (amt * W_) / lim; cash -= amt; dn[z] = 1; }
    } }
    if (F & 4) owed = 0;
    if (st) { st.c += cash / (units * p + cash); st.d++; } if (rec) { rec.v[i] = units * p + cash; rec.c[i] = cash; }
    while (cuts && ci < cuts.length && i + 1 === cuts[ci]) { out[ci++] = Math.log((units * p + cash) / (du * p)); }
  }
  const pe = c[b - 1]; if (cuts) return out; return { v: units * pe + cash, inv: b - i0, dca: du * pe };
}
const BASEV = { p: 'B' };
// ---------- подбор: 17 монет отбора, дни ≤ 2023-12-31, окна от начала и с 1 января ----------
const TEND = T('2023-12-31'); let TS_ = null;
const trainT = () => { if (TS_) return TS_; TS_ = []; for (const X of L.G.sel) { const b = cutN(X, TEND); if (b < 400) continue; const w = [0]; for (let y = 2016; y < 2024; y++) { const a = at0(X, T(y + '-01-01')); if (a > 60 && b - a >= 365) w.push(a); } TS_.push({ X, b, w }); } return TS_; };
/* objT(vr, seed) → { J: средний лог к DCA, t: обороты групп, c: средняя доля резерва, x: по монетам } */
function objT(vr, seed = 0) { const t = new Float64Array(8); let cs = 0, dd = 0, s = 0; const S = trainT(), xx = []; for (const { X, b, w } of S) { const R = comp(X, vr, seed); let z = 0; for (const a of w) { let m = Infinity; for (const lag of [0, 1]) { const st = lag ? null : { t: new Float64Array(8), c: 0, d: 0 }, r = sim(X, R, a, b, lag, null, st); m = Math.min(m, Math.log(r.v / r.dca)); if (st) { for (let k = 0; k < 8; k++) t[k] += (st.t[k] / st.d) * (365 / w.length); cs += st.c / st.d / w.length; } } z += m; } xx.push(z / w.length); s += z / w.length; } const n = S.length; return { J: s / n, t: Array.from(t, (x) => x / n), c: cs / n, x: xx }; }
const turnOf = (p, t) => (Array.isArray(p) ? p.reduce((s, k) => s + (k === 'O' ? 0 : turnOf(k, t)), 0) : p === 'W' ? t[5] : p === 'O' ? t[6] : PARTS[p].reduce((s, k) => s + t[k], 0));
// кривая «одного множителя»
const LG = []; for (let k = -12; k <= 12; k++) LG.push(Math.exp((k / 12) * Math.log(12)));
const curve = (p, ob = objT) => LG.map((lam) => { const r = ob({ p, lam }); return { lam, J: r.J, t: turnOf(p, r.t), c: r.c }; });
function interp(cv, key, y) { const s = cv.slice().sort((a, b) => a[key] - b[key]); if (y <= s[0][key]) return s[0].J; const e = s[s.length - 1]; if (y >= e[key]) return e.J; for (let k = 1; k < s.length; k++) if (y <= s[k][key]) { const a = s[k - 1], b = s[k], w = b[key] - a[key] > 1e-12 ? (y - a[key]) / (b[key] - a[key]) : 0; return a.J + w * (b.J - a.J); } return e.J; }
const ctl = (cv, r, p) => Math.max(interp(cv, 't', turnOf(p, r.t)), interp(cv, 'c', r.c));
// ---------- портфель и широкая мера ----------
function portOf(decF, { coins = USER, starts = SF, t1 = Infinity, lags = [0, 1], st = null } = {}) { const Ds = coins.map(({ X }) => decF(X)), Ns = coins.map(({ X }) => cutN(X, t1)), out = []; for (const t0 of starts) { let w = Infinity; for (const lag of lags) { let v = 0, inv = 0; for (let k = 0; k < coins.length; k++) { const { X, w: wt } = coins[k], a = at0(X, t0); if (a >= Ns[k]) continue; const s1 = st && lag === lags[0] ? { t: new Float64Array(8), c: 0, d: 0 } : null, r = sim(X, Ds[k], a, Ns[k], lag, null, s1); if (s1) { const u = wt * s1.d; for (let z = 0; z < 8; z++) st.t[z] += wt * s1.t[z]; st.c += wt * s1.c; st.d += u; } v += wt * r.v; inv += wt * r.inv; } if (inv > 0) w = Math.min(w, Math.log(v / inv)); } out.push(w); } const f = out.filter(isFinite); return { x: out, med: q(f, 0.5), p10: q(f, 0.1) }; }
function wideOf(decF, { coins = UNIQ, t0 = -Infinity, t1 = Infinity, min = 1, lags = [0, 1], st = null } = {}) { const r = coins.map((X) => { const a = at0(X, t0), b = cutN(X, t1); if (b - a < min) return NaN; const R = decF(X); let w = Infinity; for (const lag of lags) { const s1 = st && lag === lags[0] ? { t: new Float64Array(8), c: 0, d: 0 } : null, s = sim(X, R, a, b, lag, null, s1); if (s1) { for (let z = 0; z < 8; z++) st.t[z] += s1.t[z]; st.c += s1.c; st.d += s1.d; } w = Math.min(w, Math.log(s.v / s.dca)); } return w; }); const f = r.filter(isFinite); return { r, mean: f.reduce((s, x) => s + x, 0) / f.length, n: f.length }; }
const decOf = (vr, seed = 0) => { const m = new Map(); return (X) => { let d = m.get(X); if (!d) m.set(X, (d = comp(X, vr, seed))); return d; }; };
const sg = Q.sg, log = (name) => { const f = D + name + '.txt'; fs.writeFileSync(f, ''); return (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(f, s + '\n'); }; };
const NP = +(process.env.NP || 2); const pmap = (l, f) => Q.pmap(l, f, NP);
module.exports = { Q, D, BX, GR, PARTS, MEAS, GAPS, PH, GF, pct, base, mkt, feat, donors, remap, comp, sim, trainT, objT, turnOf, LG, curve, interp, ctl, portOf, wideOf, decOf, sg, log, pmap, BASEV, UNIQ, USER, SF, T, L, q, rng, cutN, at0, TEND, main: !process.env.C26_SH };
