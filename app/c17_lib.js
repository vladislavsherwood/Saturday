/* c17: продажи по просадке BTC от месячной скользящей средней (research/c17_journal.md, бриф research/brief_c17.md).
   Основа — «combo8 с F75p» (c11_cands.ALL.F75p), стенд c11 (чистая выборка c10b 'drop'). Движок c17_px.js (= c11_px + pol.sf) подменяет c11_px во всей цепочке;
   портфель — c17_port.js (= c11_port + pol.sf). Без pol.sf оба считают ровно как c11 (проверка — c17_r0.js).
   d(X, j, o) — отклонение цены от скользящей средней на день j (только прошлое, включая закрытие дня j): src 'btc' (рынок) | 'coin' (сама монета), w — окно, ma 'sma' | 'ema'.
   dm(o) — политика: продажи правил (a < 0) × kLo при d < −lo, × kHi при d > hi (множитель ≥ 0; 0 — продажи нет); fam — только семьи; win — окно дат, где правка выключена.
   Логи — scratchpad/c17/. */
const fs = require('fs');
{ const Mod = require('module'), pth = require.resolve('./c11_px.js'); const m = new Mod(pth, module); m.filename = pth; m.loaded = true; m.exports = require('./c17_px.js'); require.cache[pth] = m; }
const B = require('./c11_lib.js');
const CA = require('./c11_cands.js');
const { C, P, PF, sg, L1, T, N } = B;
const F75p = CA.ALL.F75p;
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c17/';
fs.mkdirSync(LOG, { recursive: true });
function tee(name) { const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
let BASE = F75p;
function setBase(pol = F75p) { BASE = pol; P.setBaseline(C.mini, pol); }
setBase(F75p);
const PT = require('./c17_port.js');
function evalPort(coins, mechF, { pol = BASE, S = C.mini, lags = [0, 1], h1 = true } = {}) {
  const one = (t0, t1) => { let w = Infinity; for (const lag of lags) { const r = PT.port(coins, S, pol, { t0, t1, lag, mech: mechF ? mechF() : null }); if (r.inv > 0) w = Math.min(w, Math.log(r.val / r.inv)); } return w; };
  const full = PF.SF.map((t) => [t, one(t, Infinity)]).filter(([, x]) => isFinite(x));
  const hh1 = h1 ? PF.SH1.map((t) => [t, one(t, PF.H1END)]).filter(([, x]) => isFinite(x)) : [];
  return { full, h1: hh1 };
}
const PBM = new Map();
const pfBase = (base = BASE) => { if (!PBM.has(base)) PBM.set(base, evalPort(PF.USER, null, { pol: base })); return PBM.get(base); };
function pf(pol, o = {}) {
  const b = pfBase(o.base || BASE), sb = PF.summ(b), x = evalPort(o.coins || PF.USER, null, { pol, S: o.S || C.mini, h1: o.h1 !== false }), s = PF.summ(x);
  const d = x.full.map(([, v], k) => v - b.full[k][1]);
  const up = d.filter((v) => v > 1e-9).length, dn = d.filter((v) => v < -1e-9).length;
  return { med: s.med - sb.med, p10: s.p10 - sb.p10, h1: s.h1 - sb.h1, h2: s.h2 - sb.h2, up, dn, n: d.length, fr: up / d.length, d, abs: s,
    txt: `портфель Δмед ${sg(s.med - sb.med)} (${sb.med.toFixed(3)}→${s.med.toFixed(3)}) Δp10 ${sg(s.p10 - sb.p10)} h1 ${sg(s.h1 - sb.h1)} h2 ${sg(s.h2 - sb.h2)} лучше/хуже ${up}/${dn} из ${d.length}` };
}
function mine(pol) { return B.MINEX().map((X) => { const a = B.EW(X, BASE), b = B.EW(X, pol); return { nm: X.name, a, b, d: L1(b) - L1(a) }; }); }
const mineTxt = B.mineTxt;
function stand(nm, pol, o = {}) {
  const r = C.run(nm, o.S || C.mini, pol, { w: 40, quiet: true });
  const sx = B.strictG(r.RS); r.sx = sx; r.okx = !sx.length && r.dseg.all > 0 && r.n100 && r.n100.m > 0 && r.hv.h2 >= 0;
  r.line = r.s + ` || строгая экз+50: ${sx.length ? '✗ ' + sx.slice(0, 4).join(',') : '✔'}`;
  return r;
}
// строка: подбор (Δ отбора, h1 стенда, h1 портфеля, Σ) | проверка (доход, строгая экз+50, 100н, h2) | портфель (к основе)
function scr(nm, pol, o = {}) {
  const r = stand(nm, pol, o), { BS } = P.baseline();
  const dsel = L1(r.RS.sel.all.med) - L1(BS.sel.all.med);
  const p = o.nopf ? null : pf(pol, o);
  const tune = dsel + r.hv.h1 + (p ? p.h1 : 0);
  const line = `${nm.padEnd(o.w || 34)} подбор: отб ${sg(dsel)} h1 ${sg(r.hv.h1)} пф-h1 ${p ? sg(p.h1) : '—'} Σ ${sg(tune)} | доход ${sg(r.dseg.all)} (к${sg(r.dseg.big)} а${sg(r.dseg.alt)} м${sg(r.dseg.meme)}) стр.экз+50 ${r.sx.length ? '✗' : '✔'} стр.отб ${r.w && /sel/.test(r.w) ? '✗' : '✔'} 100н ${sg(r.n100.m)} ${r.n100.u}/${r.n100.d} h2 ${sg(r.hv.h2)}` +
    (p ? ` | ПФ ${sg(p.med)} p10 ${sg(p.p10)} ${p.up}/${p.dn}` : '') + (r.sx.length ? ' | ' + r.sx.slice(0, 3).join(',') : '');
  if (!o.quiet) console.log(line);
  return { r, p, dsel, tune, line };
}
// только подбор: отбор + h1 стенда + h1 портфеля (проверочные группы не печатаются)
function tuneOnly(nm, pol, o = {}) {
  const r = stand(nm, pol, o), { BS } = P.baseline();
  const dsel = L1(r.RS.sel.all.med) - L1(BS.sel.all.med);
  const x = evalPort(PF.USER, null, { pol, S: o.S || C.mini }), b = pfBase(BASE); const ph1 = PF.summ(x).h1 - PF.summ(b).h1;
  const tune = dsel + r.hv.h1 + ph1;
  const line = `${nm.padEnd(o.w || 34)} подбор: отб ${sg(dsel)} h1 ${sg(r.hv.h1)} пф-h1 ${sg(ph1)} Σ ${sg(tune)}`;
  if (!o.quiet) console.log(line);
  return { r, dsel, h1: r.hv.h1, ph1, tune, line };
}

// ---------- отклонение от скользящей средней ----------
const K = N.K, T0 = K.T0, NT = K.NT;
// календарь BTC без дыр (перенос вперёд)
const BTCC = Float64Array.from(K.BTC); for (let i = 1; i < NT; i++) if (!isFinite(BTCC[i]) && isFinite(BTCC[i - 1])) BTCC[i] = BTCC[i - 1];
function devOf(c, w, ma) { // c — ряд цен; отклонение c / MA − 1 (MA включает текущий день), NaN, пока истории < w
  const n = c.length, o = new Float64Array(n).fill(NaN);
  if (ma === 'ema') { const al = 2 / (w + 1); let e = NaN, m = 0; for (let i = 0; i < n; i++) { const x = c[i]; if (!isFinite(x)) { m = 0; e = NaN; continue; } e = isFinite(e) ? e + al * (x - e) : x; m++; if (m >= w) o[i] = x / e - 1; } return o; }
  let s = 0, m = 0; for (let i = 0; i < n; i++) { const x = c[i]; if (!isFinite(x)) { s = 0; m = 0; continue; } s += x; m++; if (m > w) { s -= c[i - w]; m = w; } if (m >= w) o[i] = x / (s / w) - 1; }
  return o;
}
const BDEV = new Map(); const bdev = (w, ma) => { const k = w + ma; if (!BDEV.has(k)) BDEV.set(k, devOf(BTCC, w, ma)); return BDEV.get(k); };
const DC = new WeakMap();
// ряд отклонений на днях монеты X
function dser(X, { src = 'btc', w = 30, ma = 'sma' } = {}) {
  let m = DC.get(X); if (!m) DC.set(X, (m = new Map())); const k = src + w + ma; if (m.has(k)) return m.get(k);
  let a; if (src === 'btc') { const cal = bdev(w, ma); a = Float64Array.from(X.ind.t, (t) => { const i = t - T0; return i >= 0 && i < NT ? cal[i] : NaN; }); } else a = devOf(X.c, w, ma);
  m.set(k, a); return a;
}
// политика: множитель продаж правил по отклонению. o = { src, w, ma, lo, kLo, hi, kHi, fam, win: [a, b], base }
const A0 = F75p.c7_act;
function dm(o = {}) {
  const base = o.base || F75p, ca = base.c7_act || A0, so = { src: o.src || 'btc', w: o.w || 30, ma: o.ma || 'sma' };
  const wa = o.win ? T(o.win[0]) : null, wb = o.win ? T(o.win[1]) : null;
  const c7 = (ctx) => { let a = ca(ctx); if (!(a < 0)) return a; if (o.fam && !o.fam.includes(ctx.r.f)) return a;
    const t = ctx.X.ind.t[ctx.j]; if (wa != null && t >= wa && t <= wb) return a;
    const d = dser(ctx.X, so)[ctx.j]; if (!isFinite(d)) return a;
    let k = 1; if (o.lo != null && d < -o.lo) k = o.kLo; else if (o.hi != null && d > o.hi) k = o.kHi; else if (o.kMid != null) k = o.kMid;
    if (k === 1) return a; return k <= 0 ? 1e-6 : Math.max(-1, a * k); };
  return { ...base, c7_act: c7 };
}
// точность продаж: сделки правил (продажи) прогона pol на группах gs, сдвиг 0; для каждой — цена через h дней к цене продажи.
// Возвращает по h: доля денег, проданных выше будущей цены (≥ 0 — продали «правильно»), средний лог (будущая / продажа), взвеш. по деньгам; и разбивку по корзинам d.
function sellsOf(pol, gs = ['sel'], o = {}) {
  const G = P.load(); const out = [];
  for (const g of gs) for (const X of (g === 'mine' ? B.MINEX() : G[g])) {
    const { tr } = P.edge(X, C.mini, o.lag || 0, 'full', true, pol);
    for (const t of tr) if (t.s < 0) out.push({ X, i: t.i, amt: t.amt, p: t.p, d: dser(X, { src: 'btc', w: 30, ma: 'sma' })[t.i - 1 - (o.lag || 0)] });
  }
  return out;
}
function acc(sells, hs = [30, 90]) {
  const r = {}; for (const h of hs) { let W = 0, up = 0, lg = 0, n = 0; for (const s of sells) { const k = s.i + h; if (k >= s.X.n) continue; const f = s.X.c[k] / s.p; W += s.amt; n++; if (f < 1) up += s.amt; lg += s.amt * Math.log(f); }
    r[h] = { n, W, ok: W ? up / W : NaN, lg: W ? lg / W : NaN }; }
  return r;
}
const accTxt = (r) => Object.entries(r).map(([h, x]) => `${h}д: n ${x.n} $${(x.W / 1000).toFixed(0)}k выше будущей ${(100 * x.ok).toFixed(1)}% лог ${sg(x.lg)}`).join(' | ');
module.exports = { ...B, B, CA, F75p, LOG, tee, setBase, stand, pf, pfBase, evalPort, PT, mine, mineTxt, scr, tuneOnly, base: () => BASE, devOf, bdev, dser, dm, BTCC, sellsOf, acc, accTxt, A0 };
