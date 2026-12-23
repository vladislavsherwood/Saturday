/* c27: плавные пороги (research/c27_journal.md). Поверх c26_lib.js / c26_wf.js (только чтение; их экспорт дополняется в памяти, файлы не меняются).
   decF(форма)(X, P, I) → частичные решения дня; sim — сам выбирает жёсткий счёт c26 или мягкий; без формы (null) — ровно c26.
   Форма: { k: 'L'|'H'|'M', W, n, keys, abs, two } — L: линейный переход ±W; H: гистерезис (выключение на W дальше); M: среднее сигнала за n дней (можно вместе с W);
   abs: ширины «две ошибки источника»; two: 1 — половина веса от второго источника (доля всех стейблов DefiLlama, альты без прочих стейблов).
   Решение дня: S — доля монет на продажу, dep — доля взноса в покупку, Bi — доля резерва сейчас, Bd — отложить, pb — вес «не продаём». */
const Q = require('./c26_lib.js'), fs = require('fs'); const { TH, ACT0, FAM, USER, UNIQ, SF, q, T } = Q; const hard = { dec: Q.dec, sim: Q.sim, stitch: Q.stitch };
const D = Q.D.replace('c26', 'c27'); fs.mkdirSync(D, { recursive: true });
const K14 = ['othd', 'fng52', 'usdt', 'dfT', 'dfR', 'usdtd', 'usdtS', 'fng10', 'oi28', 'fund', 'oi8', 'btcr', 'mvrv', 'topO'], K5 = ['othd', 'fng52', 'usdt', 'dfT', 'dfR'];
const ABS = { othd: 0.5, usdt: 0.0214, usdtS: 0.024, dfT: 0.0196, dfR: 0.0193, usdtd: 0.152, fng52: 4, fng10: 4, oi28: 2, oi8: 2, btcr: 1, fund: 0.2, topO: 0.5, mvrv: 0.05 }; // две ошибки источника c26
const r6 = (x) => Math.round(x * 1e6) / 1e6, sellA = (a, m) => r6(Math.max(-1, a * m)), buyA = (a, m) => r6(1 + (a - 1) * m);
// второй источник: доля всех долларовых стейблов (DefiLlama / вся капитализация; вся капитализация = цена BTC × выпуск / доля BTC)
let S2 = null;
function second() {
  if (S2) return S2; const DC = require('./c22_data.js').DC, R = (f) => JSON.parse(fs.readFileSync(DC + f, 'utf8')); const dom = R('dominances_v3.json'), ll = R('llama_stables.json'), bx = USER[0].X.name === 'BTC' ? USER[0].X : null;
  const px = new Map(); { const o = R('ohlcv_BTC_USD.json'); const t = o.t || o.dates || o.time, c = o.c || o.close || (o.v && o.v.map((v) => v[3])); t.forEach((d, i) => px.set(typeof d === 'string' ? T(d.slice(0, 10)) : d > 1e6 ? Math.floor(d / 86400) : d, c[i])); }
  const lm = new Map(ll.map((r) => [Math.floor(+r.date / 86400), r.totalCirculatingUSD.peggedUSD])); const sup = (t) => { const H = [[T('2009-01-03'), 0, 50], [T('2012-11-28'), 10.5e6, 25], [T('2016-07-09'), 15.75e6, 12.5], [T('2020-05-11'), 18.375e6, 6.25], [T('2024-04-20'), 19.6875e6, 3.125]]; let h = H[0]; for (const x of H) if (t >= x[0]) h = x; return h[1] + (t - h[0]) * 144 * h[2]; };
  const m = new Map(); dom.t.forEach((d, i) => { const t = T(d), p = px.get(t), l = lm.get(t); const tot = p && dom.btc[i] ? (p * sup(t)) / (dom.btc[i] / 100) : NaN; const s = l ? (l / tot) * 100 : NaN; m.set(t, { s, a: 100 - dom.btc[i] - (dom.eth[i] || 0) - s, u: dom.usdt[i], tot }); });
  const ts = [...m.keys()].sort((a, b) => a - b); const w = []; let sum = 0; for (const t of ts) { const o = m.get(t); if (isFinite(o.s)) { w.push(o.s); sum += o.s; if (w.length > 200) sum -= w.shift(); } o.r = w.length === 200 && isFinite(o.s) ? o.s / (sum / 200) : NaN; } S2 = { m, ts }; return S2;
}
const _s2 = new WeakMap(); let T2 = null;
function sec(X) { let o = _s2.get(X.ind); if (o) return o; const { m } = second(), n = X.ind.fng.length, s = new Float64Array(n).fill(NaN), a = s.slice(), r = s.slice(); for (let j = 0; j < n; j++) { const x = m.get(X.t[j]); if (x) { s[j] = x.s; a[j] = x.a; r[j] = x.r; } } o = { usdtd: s, othd: a, usdt: r }; _s2.set(X.ind, o); return o; }
// порог второго источника — тот же процент дней, что у первого (BTC, с 2018 г.)
function thr2() { if (T2) return T2; const X = USER.map((u) => u.X).sort((a, b) => b.n - a.n)[0], s = sec(X), f = T('2018-06-01'); T2 = {}; for (const [k, i] of [['othd', 'othd'], ['usdt', 'usdt'], ['usdtS', 'usdt'], ['usdtd', 'usdtd']]) { let c = 0, n = 0; const v = []; for (let j = 0; j < X.n; j++) if (X.t[j] >= f && isFinite(s[i][j]) && isFinite(X.ind[i][j])) { n++; if (X.ind[i][j] < TH[k].v) c++; v.push(s[i][j]); } T2[k] = q(v, c / n); } return T2; }
const dW = (k, t, f) => (!f || !f.keys.includes(k) ? 0 : f.abs ? ABS[k] * (f.am || 1) : (f.W || 0) * (TH[k].k === '1' ? Math.abs(t - 1) : Math.abs(t)));
const low = (x, t, d) => (d > 0 ? (x <= t - d ? 1 : x >= t + d ? 0 : x === x ? (t + d - x) / (2 * d) : 0) : x < t ? 1 : 0); // вес «x < t»
const upW = (x, t, d) => (d > 0 ? (x >= t + d ? 1 : x <= t - d ? 0 : x === x ? (x - t + d) / (2 * d) : 0) : x > t ? 1 : 0);
const avg = (a, n) => { const o = new Float64Array(a.length); for (let j = 0; j < a.length; j++) { let s = 0, c = 0; for (let k = 0; k < n && j - k >= 0; k++) { s += a[j - k]; c++; } o[j] = s / c; } return o; };
/* веса условий */
const C_ = [['f10', 'fng10', 'fng', 0], ['f52', 'fng52', 'fng', 0], ['ud', 'usdtd', 'usdtd', 0], ['u', 'usdt', 'usdt', 1], ['uS', 'usdtS', 'usdt', 1], ['od', 'othd', 'othd', 0], ['o8', 'oi8', 'oidd30', 0], ['br', 'btcr', 'btcr30', 1], ['fu', 'fund', 'fund30', 1], ['mv', 'mvrv', 'mvrv', 0], ['tO', 'topO', 'oth90', 1], ['dT', 'dfT', 'upk10', 1], ['dR', 'dfR', 'upk10', 0]];
function weights(X, P, f, I) {
  const n = X.n, t = P.th, H = f && f.k === 'H', L = f && f.k !== 'H' ? f : f && f.L ? f : null, W = {}, MA = f && f.n > 1 ? f.n : 0;
  for (const [nm, k, ind, up] of C_) { const s = nm === 'uS' && I.usdS ? I.usdS : nm === 'dR' && I.upkR ? I.upkR : I[ind], v = t[k], a = new Float64Array(n), inS = f && f.keys.includes(k), d = L ? dW(k, v, L) : 0; const ge = nm === 'dT';
    const g = f && inS && H ? Math.abs(f.H * (TH[k].k === '1' ? v - 1 : v)) : 0; let st = 0;
    for (let j = 0; j < n; j++) { const x = s[j]; let w = up ? (ge && !d ? (x >= v ? 1 : 0) : upW(x, v, d)) : low(x, v, d); if (g) { const far = up ? upW(x, v - g, d) : low(x, v + g, d); if (w > st) st = w; else if (far < st) st = far; w = st; } a[j] = w; }
    if (f && f.two && inS && (k === 'othd' || k === 'usdt' || k === 'usdtS' || k === 'usdtd')) { const s2 = (I.sec2 || sec(X))[k === 'usdtS' ? 'usdt' : k], b = thr2()[k], v2 = TH[k].k === '1' ? 1 + ((b - 1) * (v - 1)) / (TH[k].v - 1) : (b * v) / TH[k].v, d2 = L ? dW(k, v2, L) : 0; for (let j = 0; j < n; j++) if (isFinite(s2[j])) a[j] = (a[j] + (up ? upW(s2[j], v2, d2) : low(s2[j], v2, d2))) / 2; }
    W[nm] = MA && inS ? avg(a, MA) : a; }
  // вынос OI −28: вес «порог выше ряда» (покупка) и вес «минимум за 20 дн уже ниже порога, а ряд выше» (отложенная покупка, первый день)
  { const v = t.oi28, d = L ? dW('oi28', v, L) : 0, inS = f && f.keys.includes('oi28'), c = new Float64Array(n), y = new Float64Array(n), g = inS && H ? Math.abs(f.H * v) : 0; let st = 0, pp = 0;
    for (let j = 0; j < n; j++) { let w = low(I.oidd30[j], v, d); if (g) { const far = low(I.oidd30[j], v + g, d); if (w > st) st = w; else if (far < st) st = far; w = st; } c[j] = w; const pd = I.lsr[j] > t.lsrH && I.lsrmin20[j] < t.lsrL && I.oidd30[j] === I.oidd30[j] && (d > 0 || g > 0 || I.oidd30[j] > v) ? Math.max(0, low(I.oimin20[j], v, d) - w) : 0; y[j] = Math.max(0, pd - pp); pp = pd; }
    W.o28 = MA && inS ? avg(c, MA) : c; W.dly = MA && inS ? avg(y, MA) : y; }
  return W;
}
const NB = ['f10', 'f52', 'ud', 'u', 'uS', 'od', 'o8', 'br', 'fu', 'mv', 'tO'];
function decS(X, P, f, I = X.ind) {
  const n = X.n, t = P.th, A = P.act, M = P.mul, on = P.on, W = weights(X, P, f, I), eps = 1e-9;
  const { fng, usdt, usdtd, oidd30, btcr30, age, meme, btcath, oth90, hi90, up90, hvv, isbig, isalt, beta180, rel180, corr180, vol180, agau30, op_vvix, op_dvp, au_r30, k4_mvmin180, mvrv } = I, btcath2 = I.btcath2;
  const S = new Float64Array(n), dep = new Float64Array(n), Bi = new Float64Array(n), Bd = new Float64Array(n), pb = new Float64Array(n), fl = new Uint8Array(n), wR = W.dR, q1 = new Int8Array(n);
  const fz = new Int8Array(12), b = new Uint8Array(11), w11 = NB.map((k) => W[k]); let fd = -1e9, ago = NaN, st = -1, last = -1e9;
  for (let j = 0; j < n; j++) {
    const fg = fng[j], o9 = oth90[j], ba = btcath[j], me = meme[j] > 0.5, big = isbig[j] > 0.5, brOk = btcr30[j] === btcr30[j], h = hvv[j]; let F = 0;
    if (W.u[j] * W.od[j] > eps) { if (j - last > 10) st = j; last = j; if (j === st) F |= 8; } else if (st >= 0 && j - last === 10) F |= 4;
    if (fg < t.fdF) fd = j; const qt = btcath2[j] < t.qtB && o9 > t.qtO; ago = qt || (ba < t.topB && W.tO[j] >= 0.5 && o9 === o9) ? 0 : ago + 1;
    const f40 = fg < t.fng40; let m = 0; for (let k = 0; k < 11; k++) { const w = w11[k][j]; if (w > eps && w < 1 - eps) fz[m++] = k; else b[k] = w >= 1 - eps ? 1 : 0; }
    const w2 = W.o28[j], wd = Math.min(W.dly[j], 1 - w2), g52 = fg > t.fng52 || (m && w11[1][j] > eps && w11[1][j] < 1 - eps); // f = 52 ровно при жёстком пороге — ни «меньше», ни «больше»
    let s_ = 0, d_ = 0, bi = 0, bd = 0, pb_ = 0, bestW = -1;
    const rel = rel180[j] < t.relT, cb = (corr180[j] > t.corT && vol180[j] < t.volT) || big, mr = rel ? (me ? M.relMeme : M.rel) : 1;
    for (let oiS = 0; oiS < 3; oiS++) { const po = oiS === 0 ? 1 - w2 - wd : oiS === 1 ? wd : w2; if (po <= eps) continue;
      for (let z = 0; z < 1 << m; z++) {
        let pr = po; for (let y = 0; y < m; y++) { const k = fz[y], w = w11[k][j]; if (z & (1 << y)) { b[k] = 1; pr *= w; } else { b[k] = 0; pr *= 1 - w; } }
        const f52 = b[1], ud = b[2], uS = b[4], pan = b[3] && b[5], o8 = b[6], br = b[7], ff = f40 && ud;
        const c0 = b[0], c1 = oiS === 1, c2 = oiS === 2, c3 = pan && ff && o8 && uS, c4 = pan && ff && o8, c5 = pan && ff, c6 = pan && o8 && uS, c7 = pan && o8, c8 = pan;
        let k = -1;
        if (c0 && on[0]) k = 0; else if (c1 && on[1]) k = 1; else if (c2 && on[2]) k = 2; else if (c3 && on[3]) k = 3; else if (c4 && on[4]) k = 4; else if (c5 && on[5]) k = 5; else if (c6 && on[6]) k = 6; else if (c7 && on[7]) k = 7; else if (c8 && on[8]) k = 8;
        else if (on[9] && br && f52) k = 9;
        else if (on[10] && j - fd < t.fdD && b[9] && age[j] > t.ageG && !me && !br && brOk) k = 10;
        else if (on[11] && ud && f40) k = 11; else if (on[12] && f52 && ud) k = 12; else if (on[13] && br) k = 13; else if (on[14] && b[8]) k = 14; else if (on[15] && qt) k = 15; else if (on[16] && ba < t.topB && b[10]) k = 16;
        else if (on[17] && ago < t.agoD && !f52 && g52 && hi90[j] > 0.5) k = 17;
        else if (on[18] && ba > t.pmpB && up90[j] > t.up250 && h > t.hv2 && !big) k = 18; else if (on[19] && ba > t.pmpB && up90[j] > t.up275 && h > t.hv1 && !big) k = 19; else if (on[20] && ba > t.pmpB && up90[j] > t.up300) k = 20;
        else if (on[21] && isalt[j] > 0.5 && fg > t.altF && o9 > t.altO) k = 21; else if (on[22] && usdt[j] < t.euU && age[j] > t.euA && beta180[j] > t.euB) k = 22;
        if (pr > bestW) { bestW = pr; q1[j] = k; }
        if (k < 0) { d_ += pr; pb_ += pr; continue; }
        let x = A[k]; const fm = FAM[k];
        if (x < 0) { let mm = 1; if (fm === 'fear') mm = mr * (cb ? M.cbFear : 1); else if (fm === 'qt') mm = mr * (cb ? M.cbQt : 1); else if (fm === 'top') mm = mr * (cb ? M.cbTop : 1) * (isalt[j] > 0.5 ? M.altTop : 1); else if (fm === 'pump' || fm === 'fund') mm = mr; else if (fm === 'euph') mm = me ? M.euphMeme : 1; if (mm !== 1) x = sellA(x, mm); }
        if (fm === 'buy') { if (M.k1 !== 1 && agau30[j] < t.k1t && age[j] > t.k1a) x = buyA(x, M.k1); } else if (fm === 'fund') { if (M.kv && op_vvix[j] > t.kvt) x = 1e-6; }
        else if (fm === 'top' || fm === 'pump' || fm === 'euph') { if (!big) { if (h > t.hv2) x = sellA(x, M.hv2); else if (h > t.hv1) x = sellA(x, M.hv1); } if (fm !== 'euph' && op_dvp[j] < t.kdt) x = sellA(x, M.kd); }
        if (fm === 'euph' && !big && op_dvp[j] < t.kdt) x = sellA(x, M.kde);
        if (fm === 'fear' && au_r30[j] > t.k4t && age[j] > t.k1a && (!big || !(k4_mvmin180[j] < 1))) x = sellA(x, M.k4);
        if (fm === 'buy' && x > 1 && !me && M.ux !== 1) { const nb = !!c0 + !!c1 + !!c2 + !!c3 + !!c4 + !!c5 + !!c6 + !!c7 + !!c8; if (nb > M.uk) x = buyA(x, M.ux); }
        if (x < 0) s_ -= pr * x; else { pb_ += pr; if (x <= 1) d_ += pr * x; else { d_ += pr; const sh = x - 1; if (k >= 3 && k <= 8 && x > 1.0001) { F |= 1; const dw = M.def && !uS && age[j] > 0 ? W.dT[j] : 0; bi += pr * sh * (1 - dw); bd += pr * sh * dw; } else bi += pr * sh; } }
      } }
    S[j] = s_; dep[j] = d_; Bi[j] = bi; Bd[j] = bd; pb[j] = pb_; fl[j] = F;
  }
  return { soft: 1, S, dep, Bi, Bd, pb, wR, fl, q: q1, P, Pi: null };
}
const dc = (f) => (f ? (X, P, I) => decS(X, P, f, I) : hard.dec);
function stitch(X, list, dcf = hard.dec) { const p = dcf(X, list[0][1]); if (!p.soft) return hard.stitch(X, list, dcf); const n = X.n, o = { soft: 1, S: new Float64Array(n), dep: new Float64Array(n), Bi: new Float64Array(n), Bd: new Float64Array(n), pb: new Float64Array(n), wR: new Float64Array(n), fl: new Uint8Array(n), q: new Int8Array(n), P: null, Pi: new Uint8Array(n), Ps: list.map((x) => x[1]) }; let j = 0; for (let s = 0; s < list.length; s++) { const e = s + 1 < list.length ? list[s + 1][0] : Infinity; if (!(j < n && X.t[j] < e)) continue; const d = s ? dcf(X, list[s][1]) : p; while (j < n && X.t[j] < e) { for (const k of ['S', 'dep', 'Bi', 'Bd', 'pb', 'wR', 'fl', 'q']) o[k][j] = d[k][j]; o.Pi[j] = s; j++; } } return o; }
const W_ = 0.999;
function simS(X, R, i0, b, lag, rec = null) {
  const c = X.c, l = X.l, tt = X.t, age = X.ind.age, { S, dep, Bi, Bd, pb, wR, fl, Pi, Ps } = R; let P = R.P || Ps[0], cash = 0, units = 0, du = 0, owed = 0, ep = -1, buy = 0, sell = 0, sv = 0;
  const jjw = [NaN, NaN, NaN], ref = [0, 0, 0], am = new Float64Array(9), dn = new Uint8Array(9), lv = new Float64Array(9);
  for (let i = i0; i < b; i++) {
    const p = c[i], j = i - 1 - lag; du += W_ / p; const before = cash; cash += 1; let A = 0, want = 1, rel = 0, F = 0;
    if (j >= 0) { F = fl[j]; if (Pi) P = Ps[Pi[j]]; if (F & 8 && ep !== j) { owed = 0; ep = j; } A = S[j] * units * p; want = dep[j] + Bi[j] * before; if (F & 1) owed = Math.min(before + 1 - want, owed + Bd[j] * before);
      if (owed > 0 && pb[j] > 0) { if (F & 4) { rel = owed * pb[j]; owed = 0; } else if (wR[j] > 0) { const rl = owed * wR[j] * pb[j]; rel = rl; owed -= rl; const e = ((P.mul.boost - 1) * rl) / Math.max(before, 1e-9); if (e > 0) rel += Math.min(1, e) * before; } } }
    const B = Math.min(cash, want + rel), net = B - A; if (net > 0 || !(A > 0)) { units += (net * W_) / p; cash -= net; buy += Math.max(0, net - 1); } else if (net < 0) { units += net / p; cash -= net * W_; sell -= net; }
    if (j >= 0 && age[j] > 60) for (let w = 0; w < 3; w++) { const jj = j - ((tt[j] + w) % 3), o = w * 3;
      if (jj !== jjw[w]) { const M = P.mul, s = w ? M.wx : 1; jjw[w] = jj; ref[w] = c[jj > 0 ? jj : 0]; dn[o] = dn[o + 1] = dn[o + 2] = 0; lv[o] = P.th.wk1; lv[o + 1] = P.th.wk2; lv[o + 2] = P.th.wk3; am[o] = r6(M.w1 * s) * before; am[o + 1] = r6(M.w2 * s) * before; am[o + 2] = r6(M.w3 * s) * before; }
      for (let z = o; z < o + 3; z++) { if (dn[z]) continue; const lim = ref[w] * (1 - lv[z]); if (!(l[i] <= lim && cash > 0)) continue; const amt = Math.min(w ? Math.max(0, cash - owed) : cash, am[z]); if (!(amt > 0)) continue; units += (amt * W_) / lim; cash -= amt; dn[z] = 1; buy += amt; } }
    if (F & 4) owed = 0; sv += units * p + cash; if (rec) { rec.v[i] = units * p + cash; rec.c[i] = cash; }
  }
  const pe = c[b - 1]; return { v: units * pe + cash, inv: b - i0, dca: du * pe, buy, sell, sv };
}
const sim = (X, R, i0, b, lag, rec) => (R.soft ? simS : hard.sim)(X, R, i0, b, lag, rec);
// портфель и широкая мера — как в c26, но с sim, который понимает мягкие решения
const { at0, cutN } = Q;
function portOf(decF, { coins = USER, starts = SF, t1 = Infinity, lags = [0, 1] } = {}) { const Ds = coins.map(({ X }) => decF(X)), Ns = coins.map(({ X }) => cutN(X, t1)), out = [], dca = [];
  for (const t0 of starts) { let w = Infinity, dv = NaN; for (const lag of lags) { let v = 0, inv = 0, d = 0; for (let k = 0; k < coins.length; k++) { const { X, w: wt } = coins[k], a = at0(X, t0); if (a >= Ns[k]) continue; const r = sim(X, Ds[k], a, Ns[k], lag); v += wt * r.v; inv += wt * r.inv; d += wt * r.dca; } if (inv > 0) { w = Math.min(w, Math.log(v / inv)); dv = Math.log(d / inv); } } out.push(w); dca.push(dv); }
  return { x: out, dca, med: q(out.filter(isFinite), 0.5), p10: q(out.filter(isFinite), 0.1), dmed: q(dca.filter(isFinite), 0.5), dp10: q(dca.filter(isFinite), 0.1) }; }
function wideOf(decF, { coins = UNIQ, t0 = -Infinity, t1 = Infinity, min = 1, lags = [0, 1] } = {}) { const r = coins.map((X) => { const a = at0(X, t0), b = cutN(X, t1); if (b - a < min) return NaN; const R = decF(X); let w = Infinity; for (const lag of lags) { const s = sim(X, R, a, b, lag); w = Math.min(w, Math.log(s.v / s.dca)); } return w; }), f = r.filter(isFinite); return { r, mean: f.reduce((s, x) => s + x, 0) / f.length, med: q(f, 0.5), n: f.length }; }
const evalP = (P, dcf = hard.dec, wide = true) => { const m = new Map(), f = (X) => { let d = m.get(X); if (!d) m.set(X, (d = dcf(X, P))); return d; }; const p = portOf(f), w = wide ? wideOf(f).mean : NaN; return { med: p.med, p10: p.p10, wide: w, x: p.x }; };
// оборот: куплено из резерва + продано на единицу взноса и к средней стоимости счёта в год (монеты пользователя, вся история, сдвиг 0)
const softOf = (X, P) => decS(X, P, null); // жёсткие пороги через мягкий счёт
function turn(decF) { let b = 0, s = 0, v = 0, inv = 0, y = 0; const c = [0, 0]; for (const { X, w } of USER) { const R = decF(X), r = simS(X, R, 0, X.n, 0); b += (w * r.buy) / r.sv; s += (w * r.sell) / r.sv; v += w; for (let j = 0; j < X.n; j++) { c[0] += (R.Bi[j] + R.Bd[j]) * w / X.n; c[1] += R.S[j] * w / X.n; } } return { buy: (b / v) * 365, sell: (s / v) * 365, dB: (c[0] / v) * 365, dS: (c[1] / v) * 365 }; }
const log = (name) => { const f = D + name + '.txt'; fs.writeFileSync(f, ''); return (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(f, s + '\n'); }; };
Object.assign(Q, { sim, stitch, portOf, wideOf, evalP }); // для c26_wf.js (загружать после c27_lib): тот же экзамен на мягких решениях
const L = (W, keys = K14) => ({ k: 'L', W, keys }), F = { жёстко: null, Л5: L(0.05), Л10: L(0.1), 'Л2.5': L(0.025), 'Л7.5': L(0.075), Л15: L(0.15), Лш: { k: 'L', abs: 1, keys: K14 }, Г5: { k: 'H', H: 0.05, keys: K14 }, Г10: { k: 'H', H: 0.1, keys: K14 }, С2: { k: 'M', n: 2, keys: K14 }, С3: { k: 'M', n: 3, keys: K14 }, Д: { k: 'L', W: 0, two: 1, keys: K14 }, 'Л5+С3': { k: 'L', W: 0.05, n: 3, keys: K14 }, 'Л5+Г5': { k: 'H', H: 0.05, L: 1, W: 0.05, keys: K14 }, 'Л5 (5 опасных)': L(0.05, K5), 'Л10 (5 опасных)': L(0.1, K5), 'Лш (5 опасных)': { k: 'L', abs: 1, keys: K5 } };
module.exports = { ...Q, Q, D, K14, K5, ABS, F, L, hard, decS, dc, stitch, simS, sim, portOf, wideOf, evalP, softOf, turn, log, sec, second, thr2, weights };
