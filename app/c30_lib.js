/* c30: сверка с реальностью (research/c30_journal.md). Движок — копия c26_lib.sim с необязательными полями (без них расхождение 0, c30_r0.js):
   o.pe[i] — цена сделки по правилу (оценка счёта — по закрытию c), o.skip[i] = 1 — день без сделки (взнос копится), o.fee — комиссия (число), o.feeW — для лимиток, o.lo — минимумы для лимиток, o.pen — насколько глубже лимита должен пройти минимум (0,001 = 0,1%),
   o.owick(rec) — запись исполнений лимиток. book(R по монетам, o по монетам) → { med, p10, x, yr — пай, лог в год по стартам }. */
const Q = require('./c26_lib.js'); const fs = require('fs'); const SP = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/', D = SP + 'c30/'; fs.mkdirSync(D, { recursive: true });
const { USER, SF, q, at0, sg } = Q; const r6 = (x) => Math.round(x * 1e6) / 1e6;
function sim(X, R, i0, b, lag, o = {}, vv = null) {
  const c = X.c, l = o.lo || X.l, tt = X.t, age = X.ind.age, { a, fl } = R, P = R.P, pe = o.pe || c, FEE = o.fee == null ? 0.001 : o.fee, W_ = 1 - FEE, WW = 1 - (o.feeW == null ? FEE : o.feeW), pen = 1 - (o.pen || 0), skip = o.skip;
  let cash = 0, units = 0, owed = 0, rl = 0, ep = -1, pendF = 0; const jjw = [NaN, NaN, NaN], ref = [0, 0, 0], am = new Float64Array(9), dn = new Uint8Array(9), lv = new Float64Array(9);
  for (let i = i0; i < b; i++) {
    const p = pe[i], j = i - 1 - lag; const before = cash; cash += 1; let x = 1, F = 0;
    if (j >= 0) { x = a[j]; F = fl[j]; if (F & 8 && ep !== j) { owed = 0; rl = 0; ep = j; } }
    if (skip && skip[i]) { if (F & 4) owed = 0; if (vv) vv[i] = units * c[i] + cash; continue; }
    if (x < 0) { const amt = -x * units * p; if (amt > 0) { units -= amt / p; cash += amt * W_; if (o.tr) o.tr(i, -amt, p, 0); } }
    else if (x > 0) {
      let want, rel = 0;
      if (F & 1) { const share = x - 1, fr = F & 2 ? 0 : share; want = 1 + fr * before; owed = Math.min(before + 1 - want, owed + (share - fr) * before); } else want = x < 1 ? x : 1 + (x - 1) * before;
      if (owed > 0 && j >= 0) { if (F & 4) { rel = owed; owed = 0; } else if (F & 16) { rl = owed; rel = owed; owed = 0; } }
      if (rl) { const e = ((P.mul.boost - 1) * rl) / Math.max(before, 1e-9); rl = 0; if (e > 0) rel += Math.min(1, e) * before; }
      const amt = Math.min(cash, want + rel); units += (amt * W_) / p; cash -= amt; if (o.tr && amt > 0) o.tr(i, amt, p, 0);
    }
    if (j >= 0 && age[j] > 60) for (let w = 0; w < 3; w++) {
      const jj = j - ((tt[j] + w) % 3), k = w * 3;
      if (jj !== jjw[w]) { const M = P.mul, s = w ? M.wx : 1; jjw[w] = jj; ref[w] = c[jj > 0 ? jj : 0]; dn[k] = dn[k + 1] = dn[k + 2] = 0; lv[k] = P.th.wk1; lv[k + 1] = P.th.wk2; lv[k + 2] = P.th.wk3; am[k] = r6(M.w1 * s) * before; am[k + 1] = r6(M.w2 * s) * before; am[k + 2] = r6(M.w3 * s) * before; }
      for (let z = k; z < k + 3; z++) { if (dn[z]) continue; const lim = ref[w] * (1 - lv[z]); if (!(l[i] <= lim * pen && cash > 0)) continue; const amt = Math.min(w ? Math.max(0, cash - (o.nodebt ? Math.max(0, owed) : owed)) : cash, am[z]); if (o.dbg && amt > cash * (1 + 1e-9)) o.dbg(i, amt, cash); if (!(amt > 0)) continue; units += (amt * WW) / lim; cash -= amt; dn[z] = 1; if (o.tr) o.tr(i, amt, lim, 1 + z); }
    }
    if (F & 4) owed = 0; if (vv) vv[i] = units * c[i] + cash;
  }
  return units * c[b - 1] + cash;
}
const T0 = SF[0], TN = Math.max(...USER.map(({ X }) => X.t[X.n - 1])), LEN = TN - T0 + 1;
/* Rs: функция X → решения; O: функция (X, k) → поля o; lags — сдвиги (худший по логу — как в c26) */
function book(Rf = (X) => Q.dec(X, Q.P0), O = () => ({}), { lags = [0, 1], coins = USER, starts = SF, yr = true } = {}) {
  const Ds = coins.map(({ X }) => Rf(X)), Os = coins.map(({ X }, k) => O(X, k) || {}), x = [], y = [];
  for (const t0 of starts) { let w = Infinity, wy = NaN; for (const lag of lags) { let v = 0, inv = 0; const V = new Float64Array(LEN), K = new Float64Array(LEN);
    for (let k = 0; k < coins.length; k++) { const { X, w: wt } = coins[k], i0 = at0(X, t0); if (i0 >= X.n) continue; const vv = yr ? new Float64Array(X.n) : null; const r = sim(X, Ds[k], i0, X.n, lag, Os[k], vv); v += wt * r; inv += wt * (X.n - i0);
      if (yr) { let last = 0, i = i0; for (let d = X.t[i0]; d <= TN; d++) { if (i < X.n && X.t[i] === d) { last = vv[i]; K[d - T0] += wt; i++; } V[d - T0] += wt * last; } } }
    const g = Math.log(v / inv); if (g < w) { w = g; if (yr) { let s = 0, n = 0, pv = 0; for (let d = 0; d < LEN; d++) { if (!(V[d] > 0)) continue; s += Math.log(V[d] / (pv + K[d])); pv = V[d]; n++; } wy = n >= 365 ? (s / n) * 365 : NaN; } } }
    x.push(w); y.push(wy); }
  return { x, y, med: q(x, 0.5), p10: q(x, 0.1) };
}
const cmp = (A, B) => { const d = B.x.map((v, i) => v - A.x[i]), e = B.y.map((v, i) => v - A.y[i]).filter(isFinite); return { dm: B.med - A.med, dp: B.p10 - A.p10, up: d.filter((v) => v > 1e-9).length, dn: d.filter((v) => v < -1e-9).length, y: q(e, 0.5), pc: (Math.exp(q(e, 0.5)) - 1) * 100 }; };
const fmt = (r) => `Δмед ${sg(r.dm)} | Δp10 ${sg(r.dp)} | лучше/хуже ${r.up}/${r.dn} | пай ${sg(r.pc, 1)}% в год`;
const avg = (a, k) => a.reduce((s, r) => s + r[k], 0) / a.length;
/* часовые цены: h1(имя) → fn(мс) → цена открытия часа (или NaN, если часа нет) */
function npy(b) { const hl = b.readUInt16LE(8), h = b.toString('latin1', 10, 10 + hl), o = 10 + hl, n = +h.match(/\((\d+),/)[1]; const s = b.buffer.slice(b.byteOffset + o, b.byteOffset + o + n * 8); return /<i8/.test(h) ? Float64Array.from(new BigInt64Array(s), Number) : new Float64Array(s); }
function npz(p) { const b = fs.readFileSync(p), out = {}; let e = b.length - 22; while (b.readUInt32LE(e) !== 0x06054b50) e--; let c = b.readUInt32LE(e + 16); for (let k = b.readUInt16LE(e + 10); k > 0; k--) { const m = b.readUInt16LE(c + 10), cs = b.readUInt32LE(c + 20), nl = b.readUInt16LE(c + 28), xl = b.readUInt16LE(c + 30), cl = b.readUInt16LE(c + 32), lo = b.readUInt32LE(c + 42), nm = b.toString('latin1', c + 46, c + 46 + nl); const s = lo + 30 + b.readUInt16LE(lo + 26) + b.readUInt16LE(lo + 28); let z = b.subarray(s, s + cs); if (m === 8) z = require('zlib').inflateRawSync(z); out[nm.replace('.npy', '')] = npy(Buffer.from(z)); c += 46 + nl + xl + cl; } return out; }
const HC = new Map(); function h1(nm) { if (HC.has(nm)) return HC.get(nm); const f = D + 'h1/' + nm + '.npz'; let r = null; if (fs.existsSync(f)) { const z = npz(f), t = z.t, base = t[0], N = Math.round((t[t.length - 1] - base) / 36e5) + 1; const g = (k) => { const a = new Float64Array(N).fill(NaN); for (let i = 0; i < t.length; i++) a[Math.round((t[i] - base) / 36e5)] = z[k][i]; return a; }; const o = g('o'), l = g('l'), h = g('h'), c = g('c'), qv = g('qv'); r = { base, N, o, l, h, c, qv, at: (ms) => { const k = Math.round((ms - base) / 36e5); return k >= 0 && k < N ? o[k] : k === N ? c[N - 1] : NaN; } }; } HC.set(nm, r); return r; }
const NM = (X) => ({ LIGHTER: 'LIT' }[X.name] || X.name);
const log = (name) => { const f = D + name + '.txt'; fs.writeFileSync(f, ''); return (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(f, s + '\n'); }; };
const day = (t) => new Date(t * 864e5).toISOString().slice(0, 10);
module.exports = { Q, sim, book, cmp, fmt, avg, h1, npz, NM, log, day, D, SP, USER, SF, q, sg, T0, TN };
