/* c28: лимит риска на портфель (research/c28_journal.md). Монеты идут по дням вместе; счёт каждой монеты — шаг c26_lib.sim (без лимита расхождение 0, c28_r0.js), после сделок дня лимит отменяет / продаёт лишнее.
   run(coins, Ds, { t0, t1, lag, cap, rec }) → { val, inv, nav[], r[], e[], u[] } ; пай: r = (стоимость после дня − взнос дня) / стоимость вчера − 1 — взносы просадку не скрывают.
   coins: [{ X, w, from? }] — from: день, с которого монета в портфеле. cap = { g(ctx) → Int32Array групп (−1 — без потолка), lim(gid, ctx) → доля, mode: 'buy' (только не докупать) | 'trim' (раз в every дней подрезать до потолка), to: 'R' резерв той же монеты | 'B' BTC | 'O' монеты групп ниже потолка,
           scale(ctx) → множитель (вместо групп: общий риск ≤ предела, лишнее снимается у всех поровну), win: [a, b] — окно, где лимит выключен, late: 1 — доли по ценам и остаткам вчерашнего дня; okTo(k, ctx) — можно ли вливать лишнее в монету; fee — издержки сделок лимита (по умолчанию 0,1%) }. */
const Q = require('./c26_lib.js'); const { q, at0, cutN, T, USER, UNIQ, SF, P0, dec, L, rng } = Q; const fs = require('fs');
const D = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c28/'; fs.mkdirSync(D, { recursive: true });
const FEE = 0.001, W_ = 1 - FEE, r6 = (x) => Math.round(x * 1e6) / 1e6;
const DEC = new Map(), decOf = (X) => { let d = DEC.get(X); if (!d) DEC.set(X, (d = dec(X, P0))); return d; };
class Acc { // счёт монеты, взнос w в день; день i — как в c26_lib.sim
  constructor(X, R, i0, b, lag, w) { Object.assign(this, { X, R, i: i0, b, lag, w, cash: 0, units: 0, owed: 0, rl: 0, ep: -1, inv: 0, bc: 0, uP: 0, p: 0 }); this.jjw = [NaN, NaN, NaN]; this.ref = [0, 0, 0]; this.am = new Float64Array(9); this.dn = new Uint8Array(9); this.lv = new Float64Array(9); }
  step() {
    const { X, R, i, lag, w } = this, c = X.c, l = X.l, tt = X.t, p = c[i], j = i - 1 - lag, P = R.P; let { cash, units, owed } = this;
    const before = cash; cash += w; this.inv += w; let x = 1, F = 0, bc = 0;
    if (j >= 0) { x = R.a[j]; F = R.fl[j]; if (F & 8 && this.ep !== j) { owed = 0; this.rl = 0; this.ep = j; } }
    if (x < 0) { const amt = -x * units * p; if (amt > 0) { units -= amt / p; cash += amt * W_; } }
    else if (x > 0) {
      let want, rel = 0;
      if (F & 1) { const share = x - 1, fr = F & 2 ? 0 : share; want = w + fr * before; owed = Math.min(before + w - want, owed + (share - fr) * before); } else want = x < 1 ? x * w : w + (x - 1) * before;
      if (owed > 0 && j >= 0) { if (F & 4) { rel = owed; owed = 0; } else if (F & 16) { this.rl = owed; rel = owed; owed = 0; } }
      if (this.rl) { const e = ((P.mul.boost - 1) * this.rl) / Math.max(before, 1e-9); this.rl = 0; if (e > 0) rel += Math.min(1, e) * before; }
      bc = Math.min(cash, want + rel); units += (bc * W_) / p; cash -= bc;
    }
    if (j >= 0 && X.ind.age[j] > 60) for (let z3 = 0; z3 < 3; z3++) {
      const jj = j - ((tt[j] + z3) % 3), o = z3 * 3, { jjw, ref, am, dn, lv } = this;
      if (jj !== jjw[z3]) { const M = P.mul, s = z3 ? M.wx : 1; jjw[z3] = jj; ref[z3] = c[jj > 0 ? jj : 0]; dn[o] = dn[o + 1] = dn[o + 2] = 0; lv[o] = P.th.wk1; lv[o + 1] = P.th.wk2; lv[o + 2] = P.th.wk3; am[o] = r6(M.w1 * s) * before; am[o + 1] = r6(M.w2 * s) * before; am[o + 2] = r6(M.w3 * s) * before; }
      for (let z = o; z < o + 3; z++) { if (dn[z]) continue; const lim = ref[z3] * (1 - lv[z]); if (!(l[i] <= lim && cash > 0)) continue; const amt = Math.min(z3 ? Math.max(0, cash - owed) : cash, am[z]); if (!(amt > 0)) continue; units += (amt * W_) / lim; cash -= amt; dn[z] = 1; }
    }
    if (F & 4) owed = 0;
    this.cash = cash; this.units = units; this.owed = owed; this.bc = bc; this.p = p; this.i = i + 1; this.act = x;
  }
}
function run(coins, { t0, t1 = Infinity, lag = 0, cap = null, rec = false, decs = null } = {}) {
  const n = coins.length, st = coins.map(({ X, w, from }, k) => { const a = at0(X, from > t0 ? from : t0), b = cutN(X, t1); return a < b ? new Acc(X, decs ? decs[k] : decOf(X), a, b, lag, w) : null; });
  let ts = Infinity, te = -Infinity; for (const s of st) if (s) { ts = Math.min(ts, s.X.t[s.i]); te = Math.max(te, s.X.t[s.b - 1]); }
  const N = te - ts + 1; if (!(N > 0)) return null; const r = new Float64Array(N), e = new Float64Array(N), u = new Float64Array(N), v = new Float64Array(N), hv = new Float64Array(n), live = new Uint8Array(n), sh = rec ? coins.map(() => new Float32Array(N)) : null;
  let Vp = 0, cut = 0, turn = 0; const Wc = 1 - (cap && cap.fee != null ? cap.fee : FEE); const ctx = { coins, st, t: 0, lag, hv, live, V: 0, mem: {} }; const kb = coins.findIndex((c) => c.X.name === 'BTC');
  for (let t = ts, m = 0; t <= te; t++, m++) {
    let c = 0, V = 0, H = 0; ctx.t = t; const Vy = ctx.V, hy = cap && cap.late ? Float64Array.from(hv) : null;
    for (let k = 0; k < n; k++) { const s = st[k]; live[k] = 0; if (!s) continue; if (s.i < s.b && s.X.t[s.i] === t) { s.step(); live[k] = 1; c += s.w; } else s.bc = 0; hv[k] = s.units * s.p; V += hv[k] + s.cash; H += hv[k]; }
    ctx.V = V;
    if (cap && !(cap.win && t >= cap.win[0] && t <= cap.win[1])) { // лимит
      const ex = new Float64Array(n); let any = false; // сколько $ снять с монеты
      const buyOnly = cap.mode === 'buy', trimDay = !buyOnly && t % (cap.every || 7) === 0;
      const take = (ks, E) => { // сначала отмена сегодняшних покупок, потом (если день подрезки) продажа
        let B = 0; for (const k of ks) B += st[k].bc * W_; const a = Math.min(E, B); if (a > 0) for (const k of ks) { const z = (a * st[k].bc * W_) / B; ex[k] += z; } E -= a;
        if (E > 1e-9 && trimDay) { let S = 0; for (const k of ks) if (live[k]) S += hv[k] - ex[k]; if (S > 0) { const y = Math.min(E, S); for (const k of ks) if (live[k]) ex[k] += (y * (hv[k] - ex[k])) / S; } } any = true; };
      if (cap.scale) { const f = cap.scale(ctx); if (f < 1) { let S = 0; const ks = []; for (let k = 0; k < n; k++) if (hv[k] > 0) { S += hv[k]; ks.push(k); } take(ks, (1 - f) * S); } }
      if (cap.g) {
        const g = cap.g(ctx), gs = new Map(); for (let k = 0; k < n; k++) if (st[k] && g[k] >= 0) { if (!gs.has(g[k])) gs.set(g[k], []); gs.get(g[k]).push(k); } ctx.ng = gs.size;
        const base = hy ? hy : hv, Vb = hy ? Math.max(Vy, 1e-9) : V; const room = new Map();
        for (const [id, ks] of gs) { let S = 0; for (const k of ks) S += hy ? base[k] + (hv[k] > base[k] * 1.5 ? 0 : 0) + (st[k].bc * W_) : hv[k]; const lm = cap.lim(id, ctx); const E = S - lm * (hy ? Vb + c : V); if (E > 1e-9) take(ks, E); else room.set(id, -E); }
        if (any && cap.to === 'O') ctx.room = [gs, room];
      }
      if (any) {
        let pot = 0; for (let k = 0; k < n; k++) if (ex[k] > 0) { const s = st[k], un = Math.min(ex[k], s.bc * W_), sl = ex[k] - un; const back = un / W_ + sl * Wc; s.units = Math.max(0, s.units - ex[k] / s.p); turn += sl; cut += ex[k]; if (!cap.to || cap.to === 'R') s.cash += back; else { s.cash += 0; pot += back; s.ret = back; } }
        if (pot > 0) { let left = pot;
          const put = (k, a) => { const s = st[k]; s.units += (a * Wc) / s.p; left -= a; };
          if (cap.to === 'B' && kb >= 0 && live[kb]) put(kb, pot);
          if (cap.to === 'O' && ctx.room) { const [gs, room] = ctx.room; const ok = (k) => live[k] && (!cap.okTo || cap.okTo(k, ctx)); let w = 0; for (const [id] of room) for (const k of gs.get(id)) if (ok(k)) w += st[k].w; if (w > 0) for (const [id, rm] of room) { let gw = 0; for (const k of gs.get(id)) if (ok(k)) gw += st[k].w; const a = Math.min(rm, (pot * gw) / w); if (gw > 0) for (const k of gs.get(id)) if (ok(k)) put(k, (a * st[k].w) / gw); } }
          if (left > 1e-9) for (let k = 0; k < n; k++) if (ex[k] > 0) st[k].cash += (left * st[k].ret) / pot; }
        V = 0; H = 0; for (let k = 0; k < n; k++) { const s = st[k]; if (!s) continue; hv[k] = s.units * s.p; V += hv[k] + s.cash; H += hv[k]; } ctx.V = V;
      }
    }
    r[m] = Vp > 0 ? (V - c) / Vp - 1 : 0; e[m] = V > 0 ? H / V : 0; u[m] = c; v[m] = V; if (sh) for (let k = 0; k < n; k++) sh[k][m] = hv[k] / V; Vp = V;
  }
  let val = 0, inv = 0; for (const s of st) if (s) { val += s.units * s.p + s.cash; inv += s.inv; }
  return { val, inv, r, e, u, v, sh, ts, N, cut, turn, st };
}
// риск по паю: максимальная просадка, средняя потеря в худших 5% недель (непересекающиеся 7 дней), годовая доходность пая, годовой разброс
function risk(r) { let nv = 1, pk = 1, dd = 0; const w = []; let a = 1, k = 0, s = 0, s2 = 0; for (let i = 0; i < r.length; i++) { nv *= 1 + r[i]; if (nv > pk) pk = nv; dd = Math.max(dd, 1 - nv / pk); a *= 1 + r[i]; if (++k === 7) { w.push(a - 1); a = 1; k = 0; } s += r[i]; s2 += r[i] * r[i]; }
  w.sort((x, y) => x - y); const m = Math.max(1, Math.round(w.length * 0.05)); return { dd, cv: -w.slice(0, m).reduce((x, y) => x + y, 0) / m, g: Math.log(nv) / (r.length / 365), sd: Math.sqrt((s2 / r.length - (s / r.length) ** 2) * 365) }; }
const mean = (a) => { let s = 0; for (const x of a) s += x; return s / a.length; };
/* контроль К1 «просто меньше монет»: доля монет всегда ×z к базе (остальное — деньги), выравнивание каждый день с комиссией; из ряда базы */
function dilute(R, z) { const r = new Float64Array(R.N); let V = 0; for (let i = 0; i < R.N; i++) { r[i] = z * R.r[i] - FEE * z * (1 - z) * Math.abs(R.r[i]); V = V * (1 + r[i]) + R.u[i]; } return { val: V, inv: R.inv, r, N: R.N, em: z * mean(R.e) }; }
/* мера: старты SF, конец t1; прибыль — худший сдвиг, риск — худший сдвиг; риск считается по стартам с ≥ 365 днями */
const summ = (rows) => { const ok = rows.filter((x) => isFinite(x.l)), lg = ok.filter((x) => x.n >= 365), f = (k, a) => q(a.map((x) => x[k]), 0.5); return { med: f('l', ok), p10: q(ok.map((x) => x.l), 0.1), dd: f('dd', lg), cv: f('cv', lg), g: f('g', lg), em: f('em', lg), dd0: ok[0].dd, cv0: ok[0].cv, rows: ok }; };
const two = (a, b) => ({ l: Math.min(a.l, b.l), dd: Math.max(a.dd, b.dd), cv: Math.max(a.cv, b.cv), g: Math.min(a.g, b.g), em: (a.em + b.em) / 2, n: a.n });
const row = (R) => { const k = risk(R.r); return { l: Math.log(R.val / R.inv), ...k, em: R.em != null ? R.em : mean(R.e), n: R.N }; };
const NOC = { l: NaN, dd: NaN, cv: NaN, g: NaN, em: NaN, n: 0 };
function evalCap(coins, capF, { starts = SF, t1 = Infinity, lags = [0, 1], keep = false, decs = null } = {}) { const kept = []; const rows = starts.map((t0) => { const z = lags.map((lag) => { const R = run(coins, { t0, t1, lag, cap: capF ? capF() : null, decs }); if (keep) kept.push(R); return R && R.inv > 0 ? row(R) : NOC; }); return z.length > 1 ? two(z[0], z[1]) : z[0]; }); const s = summ(rows); if (keep) s.kept = kept; return s; }
const evalDil = (base, z, nl = 2) => { const rows = []; for (let i = 0; i < base.kept.length; i += nl) { const a = base.kept.slice(i, i + nl).map((R) => (R && R.inv > 0 ? row(dilute(R, z)) : NOC)); rows.push(a.length > 1 ? two(a[0], a[1]) : a[0]); } return summ(rows); };
// z, при котором у «просто меньше» мера key (em — средняя доля монет, dd — просадка) равна target
function match(base, key, target) { let lo = 0.02, hi = 1; const at = (z) => evalDil(base, z)[key]; if (at(1) <= target) return { z: 1, s: evalDil(base, 1) }; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (at(m) > target) hi = m; else lo = m; } const z = (lo + hi) / 2; return { z, s: evalDil(base, z) }; }
// ---------- группы ----------
const seg0 = (X) => (X.name === 'USELESS' ? 2 : X.ind.meme[X.n - 1] > 0.5 ? 2 : X.ind.isbig[X.n - 1] > 0.5 ? 0 : 1); // 0 крупные, 1 альты, 2 мемы
const GL = { list: (only = null) => { let a = null; return (ctx) => a || (a = ctx.coins.map(({ X }) => { const s = seg0(X); return only && !only.includes(s) ? -1 : s; })); }, coin: () => { let a = null; return (ctx) => a || (a = ctx.coins.map((_, k) => k)); }, all: () => { let a = null; return (ctx) => a || (a = ctx.coins.map(() => 0)); }, fix: (a) => () => a };
const LR = new Map(); const lret = (X) => { let r = LR.get(X); if (!r) { r = new Float64Array(X.n); for (let i = 1; i < X.n; i++) r[i] = Math.log(X.c[i] / X.c[i - 1]); LR.set(X, r); } return r; };
const CM = new Map(); // корреляция пары по дням ≤ t (кэш)
function corr(A, B, t, w) { const k = A.name + '|' + B.name + '|' + t + '|' + w; let v = CM.get(k); if (v !== undefined) return v; const ra = lret(A), rb = lret(B), a0 = Math.max(A.t[0] + 1, B.t[0] + 1, t - w + 1), e = Math.min(t, A.t[A.n - 1], B.t[B.n - 1]); let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0; for (let d = a0; d <= e; d++) { const x = ra[d - A.t[0]], y = rb[d - B.t[0]]; n++; sa += x; sb += y; aa += x * x; bb += y * y; ab += x * y; } v = n < 45 ? NaN : (ab / n - (sa * sb) / n / n) / Math.sqrt((aa / n - (sa / n) ** 2) * (bb / n - (sb / n) ** 2)); CM.set(k, v); CM.set(B.name + '|' + A.name + '|' + t + '|' + w, v); return v; }
/* группы по корреляции: раз в 91 день (сетка дат общая), окно w дней до вчера; средняя связь, слияние, пока средняя корреляция групп ≥ th; монета без 45 общих дней — в самую большую группу */
GL.corr = (th = 0.6, w = 180) => { let g = null, q0 = -1; return (ctx) => { const qn = Math.floor(ctx.t / 91); if (g && qn === q0 && ctx.nl === ctx.st.reduce((s, x) => s + (x && x.inv > 0), 0)) return g; q0 = qn; const t = Math.min(ctx.t - 1, qn * 91 - 1), n = ctx.coins.length; const act = []; for (let k = 0; k < n; k++) if (ctx.st[k] && ctx.st[k].inv > 0) act.push(k); ctx.nl = act.length;
    const ok = act.filter((k) => ctx.coins[k].X.t[0] <= t - 45), cl = ok.map((k) => [k]); const cc = (a, b) => { let s = 0; for (const x of a) for (const y of b) { const v = corr(ctx.coins[x].X, ctx.coins[y].X, t, w); s += isFinite(v) ? v : 0; } return s / a.length / b.length; };
    for (;;) { let bx = -1, by = -1, bv = th; for (let i = 0; i < cl.length; i++) for (let j = i + 1; j < cl.length; j++) { const v = cc(cl[i], cl[j]); if (v >= bv) { bv = v; bx = i; by = j; } } if (bx < 0) break; cl[bx] = cl[bx].concat(cl[by]); cl.splice(by, 1); }
    cl.sort((a, b) => b.length - a.length); g = new Array(n).fill(0); cl.forEach((c, i) => c.forEach((k) => (g[k] = i))); return g; }; };
const sg = (x, k = 3) => (x >= 0 ? '+' : '') + x.toFixed(k), pc = (x, k = 1) => (100 * x).toFixed(k) + '%';
const log = (name) => { const f = D + name + '.txt'; fs.writeFileSync(f, ''); return (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(f, s + '\n'); }; };
module.exports = { ...Q, Q, D, Acc, run, risk, dilute, summ, evalCap, evalDil, match, seg0, GL, corr, lret, decOf, sg, pc, log, mean, row, two };
