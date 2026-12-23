/* c34: набор «потолок + направление паники + плечо монеты» (research/c34_journal.md). Счёт — копия c28_lib (Acc, run) + необязательные поля; без них расхождение 0 (c34_r0.js).
   decF({ B, C1, C2, win }) → X → решения: доля базы × Б × В1, не больше 100%; В2 — правило 2 без резерва; win [a, b] — дни, где решения базовые.
   run(coins, o): o как в c28 + fee — комиссия всех сделок (по умолчанию 0,1%); tax — ставка с реализованной прибыли, раз в год со всего счёта поровну; cap.noCancel — без ежедневной отмены покупок; cap.minO — ноги потолка меньше $ пропускаются.
   Счётчики потолка (R.k): sells / buys — отдельные заявки (докупка в монету, у которой сегодня и так есть покупка, отдельной не считается), days — дни с заявками, sold — $ продаж. */
const C = require('./c28_cmc.js'), Z = require('./c31_lib.js'), I25 = require('./c25_ind.js'), fs = require('fs'); const { at0, cutN, decOf, mkCap, SF, T, q, mean, risk } = C;
const D = C.D.replace('c28', 'c34'); fs.mkdirSync(D, { recursive: true });
const r6 = (x) => Math.round(x * 1e6) / 1e6; const OWN = new Set(C.UNIQ.concat(C.USER.map((u) => u.X)));
// ряд OI у монеты честной вселенной: тикер тот же И цена та же (c25/px.json), иначе ряда нет
let PXJ = null; const OK = new Map(); function hasOI(X) { if (OK.has(X)) return OK.get(X); let ok = I25.has(X.name); if (ok && !OWN.has(X)) { if (!PXJ) { PXJ = {}; const J = JSON.parse(fs.readFileSync(C.D.replace('c28', 'c25') + 'px.json')); for (const k in J) (PXJ[k.split('/')[1]] = PXJ[k.split('/')[1]] || []).push(J[k]); } ok = false; for (const p of PXJ[X.name] || []) { const m = new Map(p.t.map((t, i) => [t, p.c[i]])), e = []; for (let i = 0; i < X.n; i += 5) { const v = m.get(X.t[i]); if (v > 0) e.push(Math.abs(Math.log(X.c[i] / v))); } e.sort((a, b) => a - b); if (e.length >= 20 && e[e.length >> 1] < 0.1) ok = true; } } OK.set(X, ok); return ok; }
function decF({ B = 0, C1 = 0, C2 = 0, win = null, all2 = 0, stat = null } = {}) { const m = new Map(); return (X) => { let d = m.get(X); if (d) return d; const b = decOf(X); if (!B && !C1 && !C2) { m.set(X, b); return b; }
  const a = B ? Float64Array.from(Z.comp(X, { p: 'F', h: { k: 'dzm', A: 0.7 } }).a) : Float64Array.from(b.a), oi = hasOI(X), v = C1 && oi ? I25.get(X, 'p_oivol') : null, mo = C2 && (oi || all2) ? I25.mkt(X, 'p_a_oc7') : null;
  for (let j = 0; j < X.n; j++) { if (win && X.t[j] >= win[0] && X.t[j] <= win[1]) { a[j] = b.a[j]; continue; } if (v && b.q[j] === 11 && v[j] < 0.2) a[j] = Math.max(-1, r6(a[j] * 2)); if (mo && b.q[j] === 2 && mo[j] < 0.2) a[j] = 1; }
  d = { ...b, a }; m.set(X, d); return d; }; }
class Acc {
  constructor(X, R, i0, b, lag, w, fee) { Object.assign(this, { X, R, i: i0, b, lag, w, W: 1 - fee, cash: 0, units: 0, owed: 0, rl: 0, ep: -1, inv: 0, bc: 0, p: 0, cb: 0, gain: 0 }); this.jjw = [NaN, NaN, NaN]; this.ref = [0, 0, 0]; this.am = new Float64Array(9); this.dn = new Uint8Array(9); this.lv = new Float64Array(9); }
  sellU(u, net) { if (this.units > 0) { const f = Math.min(1, u / this.units); this.gain += net - this.cb * f; this.cb *= 1 - f; } }
  step() {
    const { X, R, i, lag, w, W } = this, c = X.c, l = X.l, tt = X.t, p = c[i], j = i - 1 - lag, P = R.P; let { cash, units, owed } = this;
    const before = cash; cash += w; this.inv += w; let x = 1, F = 0, bc = 0;
    if (j >= 0) { x = R.a[j]; F = R.fl[j]; if (F & 8 && this.ep !== j) { owed = 0; this.rl = 0; this.ep = j; } }
    if (x < 0) { const amt = -x * units * p; if (amt > 0) { this.sellU(amt / p, amt * W); units -= amt / p; cash += amt * W; } }
    else if (x > 0) {
      let want, rel = 0;
      if (F & 1) { const share = x - 1, fr = F & 2 ? 0 : share; want = w + fr * before; owed = Math.min(before + w - want, owed + (share - fr) * before); } else want = x < 1 ? x * w : w + (x - 1) * before;
      if (owed > 0 && j >= 0) { if (F & 4) { rel = owed; owed = 0; } else if (F & 16) { this.rl = owed; rel = owed; owed = 0; } }
      if (this.rl) { const e = ((P.mul.boost - 1) * this.rl) / Math.max(before, 1e-9); this.rl = 0; if (e > 0) rel += Math.min(1, e) * before; }
      bc = Math.min(cash, want + rel); units += (bc * W) / p; cash -= bc; this.cb += bc;
    }
    if (j >= 0 && X.ind.age[j] > 60) for (let z3 = 0; z3 < 3; z3++) {
      const jj = j - ((tt[j] + z3) % 3), o = z3 * 3, { jjw, ref, am, dn, lv } = this;
      if (jj !== jjw[z3]) { const M = P.mul, s = z3 ? M.wx : 1; jjw[z3] = jj; ref[z3] = c[jj > 0 ? jj : 0]; dn[o] = dn[o + 1] = dn[o + 2] = 0; lv[o] = P.th.wk1; lv[o + 1] = P.th.wk2; lv[o + 2] = P.th.wk3; am[o] = r6(M.w1 * s) * before; am[o + 1] = r6(M.w2 * s) * before; am[o + 2] = r6(M.w3 * s) * before; }
      for (let z = o; z < o + 3; z++) { if (dn[z]) continue; const lim = ref[z3] * (1 - lv[z]); if (!(l[i] <= lim && cash > 0)) continue; const amt = Math.min(z3 ? Math.max(0, cash - owed) : cash, am[z]); if (!(amt > 0)) continue; units += (amt * W) / lim; cash -= amt; this.cb += amt; dn[z] = 1; }
    }
    if (F & 4) owed = 0;
    this.cash = cash; this.units = units; this.owed = owed; this.bc = bc; this.p = p; this.i = i + 1; this.act = x;
  }
}
const yr = (t) => new Date(t * 864e5).getUTCFullYear();
function run(coins, { t0, t1 = Infinity, lag = 0, cap = null, rec = false, dec = decOf, fee = 0.001, tax = 0 } = {}) {
  const n = coins.length, st = coins.map(({ X, w, from }) => { const a = at0(X, from > t0 ? from : t0), b = cutN(X, t1); return a < b ? new Acc(X, dec(X), a, b, lag, w, fee) : null; });
  let ts = Infinity, te = -Infinity; for (const s of st) if (s) { ts = Math.min(ts, s.X.t[s.i]); te = Math.max(te, s.X.t[s.b - 1]); }
  const N = te - ts + 1; if (!(N > 0)) return null; const r = new Float64Array(N), e = new Float64Array(N), u = new Float64Array(N), v = new Float64Array(N), hv = new Float64Array(n), live = new Uint8Array(n), sh = rec ? coins.map(() => new Float32Array(N)) : null;
  let Vp = 0, taxP = 0; const k_ = { sells: 0, buys: 0, days: 0, sold: 0, moved: 0, log: rec ? [] : null }; const W_ = 1 - fee, Wc = 1 - (cap && cap.fee != null ? cap.fee : fee); const ctx = { coins, st, t: 0, lag, hv, live, V: 0, mem: {} };
  for (let t = ts, m = 0; t <= te; t++, m++) {
    let c = 0, V = 0, H = 0; ctx.t = t;
    for (let k = 0; k < n; k++) { const s = st[k]; live[k] = 0; if (!s) continue; if (s.i < s.b && s.X.t[s.i] === t) { s.step(); live[k] = 1; c += s.w; } else s.bc = 0; hv[k] = s.units * s.p; V += hv[k] + s.cash; H += hv[k]; }
    ctx.V = V;
    if (cap && !(cap.win && t >= cap.win[0] && t <= cap.win[1])) {
      const ex = new Float64Array(n), un = new Float64Array(n), trimDay = t % (cap.every || 7) === 0, g = cap.g(ctx), room = new Float64Array(n).fill(-1); let any = false, ns = 0;
      for (let k = 0; k < n; k++) { if (!st[k]) continue; let E = hv[k] - cap.lim(g[k], ctx) * V; if (E <= 1e-9) { room[k] = -E; continue; }
        const a = cap.noCancel ? 0 : Math.min(E, st[k].bc * W_); if (a > 0) { ex[k] += a; un[k] = a; } E -= a; if (E > 1e-9 && trimDay && live[k] && hv[k] - ex[k] > 0) { const y = Math.min(E, hv[k] - ex[k]); if (!(cap.minO && y < cap.minO)) { ex[k] += y; ns++; k_.sold += y; if (k_.log) k_.log.push([t, coins[k].X.name, -y]); } } any = true; }
      if (any) { let pot = 0, nb = 0; const ret = new Float64Array(n);
        for (let k = 0; k < n; k++) if (ex[k] > 0) { const s = st[k], a = cap.noCancel ? 0 : Math.min(ex[k], s.bc * W_), sl = ex[k] - a, back = a / W_ + sl * Wc; if (sl > 0) s.sellU(sl / s.p, sl * Wc); if (a > 0) s.cb -= a / W_; s.units = Math.max(0, s.units - ex[k] / s.p); pot += back; ret[k] = back; }
        if (pot > 0) { let left = pot, w = 0; const ok = (k) => live[k] && room[k] >= 0; for (let k = 0; k < n; k++) if (ok(k)) w += st[k].w;
          if (w > 0) for (let k = 0; k < n; k++) if (ok(k)) { const s = st[k], a = Math.min(room[k], (pot * s.w) / w); if (cap.minO && a < cap.minO && !(s.bc > 0)) continue; if (a > 0) { s.units += (a * Wc) / s.p; s.cb += a; left -= a; k_.moved += a; if (!(s.bc > 0)) nb++; } }
          if (left > 1e-9) for (let k = 0; k < n; k++) if (ex[k] > 0) st[k].cash += (left * ret[k]) / pot; }
        k_.sells += ns; k_.buys += nb; if (ns || nb) k_.days++;
        V = 0; H = 0; for (let k = 0; k < n; k++) { const s = st[k]; if (!s) continue; hv[k] = s.units * s.p; V += hv[k] + s.cash; H += hv[k]; } ctx.V = V; }
    }
    if (tax && (yr(t + 1) !== yr(t) || t === te)) { let G = 0; for (const s of st) if (s) { G += s.gain; s.gain = 0; } ctx.loss = (ctx.loss || 0) + G; if (ctx.loss > 0) { const x = tax * ctx.loss, f = Math.max(0, 1 - x / V); ctx.loss = 0; taxP += x; for (const s of st) if (s) { s.units *= f; s.cash *= f; s.cb *= f; s.owed *= f; } V *= f; H *= f; } }
    r[m] = Vp > 0 ? (V - c) / Vp - 1 : 0; e[m] = V > 0 ? H / V : 0; u[m] = c; v[m] = V; if (sh) for (let k = 0; k < n; k++) sh[k][m] = hv[k] / V; Vp = V;
  }
  let val = 0, inv = 0, cb = 0, hold = 0; for (const s of st) if (s) { val += s.units * s.p + s.cash; hold += s.units * s.p; cb += s.cb; inv += s.inv; }
  return { val, inv, r, e, u, v, sh, ts, N, st, k: k_, tax: taxP, net: val - tax * Math.max(0, hold - cb + (ctx.loss || 0)) };
}
const CAP = (o = {}) => { const { win, noCancel, minO, ...x } = o, f = mkCap({ f: 'М', L: 0.2, mode: 'trim', to: 'O', ...x }); return () => Object.assign(f(), { win, noCancel, minO }); };
/* набор: { A, B, C1, C2 } → { cap, dec }; win — изменения выключены в эти дни (потолок — по дням сделки) */
const SETS = { 'А+Б+В1+В2': { A: 1, B: 1, C1: 1, C2: 1 }, 'А+Б+В1': { A: 1, B: 1, C1: 1 }, 'А+Б': { A: 1, B: 1 }, 'А': { A: 1 }, 'Б': { B: 1 }, 'В1': { C1: 1 }, 'В2': { C2: 1 }, 'В1+В2': { C1: 1, C2: 1 }, 'Б+В1': { B: 1, C1: 1 }, 'Б+В1+В2': { B: 1, C1: 1, C2: 1 }, 'А+В1+В2': { A: 1, C1: 1, C2: 1 }, 'А+В1': { A: 1, C1: 1 }, 'А+В2': { A: 1, C2: 1 } };
const mkV = (s, { win = null, capO = {}, all2 = 0 } = {}) => ({ cap: s.A ? CAP({ win, ...capO }) : null, dec: decF({ ...s, win, all2 }) });
const BASE = { cap: null, dec: decOf };
const one = (coins, v, t0, lag, o = {}) => run(coins, { t0, lag, cap: v.cap ? v.cap() : null, dec: v.dec, ...o });
/* мера: старты starts, худший из сдвигов lags; риск — худший сдвиг */
function meas(coins, v, { starts = SF, lags = [0, 1], o = {}, key = 'val' } = {}) { const x = [], dd = [], cv = []; for (const t0 of starts) { let w = Infinity, a = 0, b = 0, ok = 0, N = 0; for (const lag of lags) { const R = one(typeof coins === 'function' ? coins(t0) : coins, v, t0, lag, o); if (!R || !(R.inv > 0)) continue; ok = 1; N = R.N; w = Math.min(w, Math.log(R[key] / R.inv)); const k = risk(R.r); a = Math.max(a, k.dd); b = Math.max(b, k.cv); } x.push(ok ? w : NaN); dd.push(N >= 365 ? a : NaN); cv.push(N >= 365 ? b : NaN); } const f = (a) => a.filter(isFinite); return { x, med: q(f(x), 0.5), p10: q(f(x), 0.1), dd: q(f(dd), 0.5), cv: q(f(cv), 0.5) }; }
const cmp = (a, b) => { const d = b.x.map((y, i) => y - a.x[i]); return { dm: b.med - a.med, dp: b.p10 - a.p10, up: d.filter((y) => y > 1e-9).length, dn: d.filter((y) => y < -1e-9).length, dd: b.dd / a.dd - 1, cv: b.cv / a.cv - 1 }; };
const EPS = { '2020-03': ['2020-02-20', '2020-04-30'], '2021-05': ['2021-04-15', '2021-07-31'], 2022: ['2022-01-01', '2022-12-31'], '2024-08': ['2024-07-20', '2024-09-15'], '2025-10': ['2025-10-01', '2025-11-30'], 2026: ['2026-01-01', '2026-12-31'] };
const log = (name) => { const f = D + name + '.txt'; fs.writeFileSync(f, ''); return (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(f, s + '\n'); }; };
const pmap = (l, f) => C.pmap(l, f, 2);
module.exports = { C, Z, I25, D, hasOI, decF, run, one, meas, cmp, CAP, SETS, mkV, BASE, EPS, log, pmap, yr, USER: C.USER, SF, T, q, mean, sg: C.sg, pc: C.pc, port: C.port, UNIQ: C.UNIQ, risk, main: !process.env.C26_SH };
