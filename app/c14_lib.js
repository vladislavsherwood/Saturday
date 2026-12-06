/* c14: плечо и доп. деньги в резерв на сигналах (research/c14_journal.md, бриф research/brief_c14.md).
   Движок c14_px.js (= c11_px + pol.lev + pol.dep) подменяет c11_px во всей цепочке стенда c11 (чистая выборка c10b 'drop'); без новых полей считает как c11_px.
   Основа — «combo8 с F75p» (c11_cands.ALL.F75p). Портфель пользователя — c14_port.js (= c11_port + lev/dep + поток денег для IRR).
   Мир 0 — без базового плеча (стенд как есть). Мир 1 — с базовым плечом ×1,45 в духе combo3_margin.scheme6 (дно 25% ×2, паника доли ×2 ×1,45 (без плеча при btcdays < 60),
   разворот 100% ×1,45, отложенная 50% без плеча) — приближение схемы маржи на стенде JS (без 50/50 по дням, без шорта BTC); официальная маржа — c14_margin.py.
   Логи — scratchpad/c14/. */
const fs = require('fs');
{ const Mod = require('module'), pth = require.resolve('./c11_px.js'); const m = new Mod(pth, module); m.filename = pth; m.loaded = true; m.exports = require('./c14_px.js'); require.cache[pth] = m; }
const B = require('./c11_lib.js');
const CA = require('./c11_cands.js');
const { C, P, PF, sg, L1, T } = B;
const F75p = CA.ALL.F75p;
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c14/';
fs.mkdirSync(LOG, { recursive: true });
function tee(name) { const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
let BASE = F75p;
function setBase(pol = F75p) { BASE = pol; P.setBaseline(C.mini, pol); }
setBase(F75p);
const PT = require('./c14_port.js');
// btcdays — дней с максимума BTC (по всей истории BTC; для правила «без плеча паники при btcdays < 60» в мире 1)
{ const X = C.BY.BTC, mp = new Map(); let mx = -Infinity, d = 0; for (let i = 0; i < X.n; i++) { if (X.c[i] >= mx) { mx = X.c[i]; d = 0; } else d++; mp.set(X.ind.t[i], d); }
  const add = (Y) => { Y.ind.btcdays = Float64Array.from(Y.ind.t, (t) => (mp.has(t) ? mp.get(t) : NaN)); };
  const G = P.load(); const seen = new Set(); for (const g in G) for (const Y of G[g]) { if (!seen.has(Y)) { seen.add(Y); add(Y); } } for (const k in C.BY) if (!seen.has(C.BY[k])) { seen.add(C.BY[k]); add(C.BY[k]); } add(PF.LIT); for (const u of PF.USER) if (!seen.has(u.X)) add(u.X); }
// ---------- семьи сигналов (правила C.mini по индексу) ----------
const RI = new Map(C.mini.rules.map((r, k) => [r, k]));
const inds = (r) => r.conds.map((x) => x.ind);
function famOf(r) {
  const k = RI.get(r), is = inds(r);
  if (r.f === 'buy') { if (is.length === 1 && is[0] === 'fng') return 'fng'; if (is[0] === 'dly20_100f') return 'dly'; if (is.length === 1 && is[0] === 'oidd30') return 'oi';
    if (is.includes('usdt')) return is.includes('oidd30') ? 'panC' : 'panU'; }
  if (r.f === 'rev') return 'rev'; if (r.f === 'b60') return 'b60';
  return r.f || ('r' + k);
}
const FAM = new Map(C.mini.rules.map((r) => [r, famOf(r)]));
// «У» combo8: покупка при ≥ 3 правилах покупки и не мем (UX в c9n_lib)
const isU = (X, j) => X.ind.c8_nbuy[j] > 2.5 && X.ind.meme[j] < 0.5;
// ---------- мир 1: схема маржи scheme6 на стенде JS ----------
// партнёр неподтверждённой паники (K1): правило с теми же условиями + oidd30 < −8
const PARTNER = new Map(); for (const r of C.mini.rules) if (FAM.get(r) === 'panU') { const key = JSON.stringify(r.conds); const q = C.mini.rules.find((x) => FAM.get(x) === 'panC' && JSON.stringify(x.conds.filter((c) => c.ind !== 'oidd30')) === key); PARTNER.set(r, q); }
const buyAct = (a, m) => 1 + (a - 1) * m;
function size6(r, a) { // доля правила по scheme6 (sb 0,25, sp 2, sr 1, sd 0,5, su K1)
  const f = FAM.get(r);
  if (f === 'fng' || f === 'oi') return 1.25;
  if (f === 'dly') return 1.5;
  if (f === 'rev') return 2;
  if (f === 'panC') return 1 + Math.min(1, (a - 1) * 2);
  if (f === 'panU') { const q = PARTNER.get(r), m = r.act > 1 ? (a - 1) / (r.act - 1) : 1; return 1 + Math.min(1, (q.act - 1) * m * 2); }
  return a;
}
const LEV6 = { fng: 2, oi: 2, panC: 1.45, panU: 1.45, rev: 1.45 };
// k6(ctx) — плечо схемы по семье (паника без плеча при btcdays < 60)
const k6 = (ctx, lp = 1.45, lr = 1.45, lb = 2) => { const f = FAM.get(ctx.r); if (f === 'fng' || f === 'oi') return lb; if (f === 'rev') return lr; if (f === 'panC' || f === 'panU') return ctx.X.ind.btcdays[ctx.j] < 60 ? 1 : lp; return 1; };
// мир 1: политика pol (обычно F75p) + доли и плечо scheme6; extraK(ctx, k) → новое плечо поверх схемы
function w1(pol = F75p, o = {}) {
  const ca = pol.c7_act;
  const c7 = (ctx) => { const a = ca ? ca(ctx) : ctx.a; return a > 1 ? size6(ctx.r, a) : a; };
  const lev = { rate: 0.11, ...(o.lev || {}), ktag: 'b', k: (ctx) => { const k0 = k6(ctx, o.lp, o.lr, o.lb); return o.extraK ? o.extraK(ctx, k0) : k0; } };
  if (o.kx) lev.kx = o.kx; // доп. плечо на сигнале поверх схемы (займы 'x', к ним относятся rep / days / ret)
  return { ...pol, c7_act: c7, lev };
}
const W1 = w1(F75p);
// ---------- портфель ----------
function evalPort(coins, { pol = BASE, S = C.mini, lags = [0, 1], h1 = true } = {}) {
  const one = (t0, t1) => { let w = Infinity; for (const lag of lags) { const r = PT.port(coins, S, pol, { t0, t1, lag }); if (r.inv > 0) w = Math.min(w, Math.log(r.val / r.inv)); } return w; };
  const full = PF.SF.map((t) => [t, one(t, Infinity)]).filter(([, x]) => isFinite(x));
  const hh1 = h1 ? PF.SH1.map((t) => [t, one(t, PF.H1END)]).filter(([, x]) => isFinite(x)) : [];
  return { full, h1: hh1 };
}
const PBM = new Map();
const pfBase = (base = BASE) => { if (!PBM.has(base)) PBM.set(base, evalPort(PF.USER, { pol: base })); return PBM.get(base); };
function pf(pol, o = {}) {
  const b = pfBase(o.base || BASE), sb = PF.summ(b), x = evalPort(o.coins || PF.USER, { pol, h1: o.h1 !== false }), s = PF.summ(x);
  const d = x.full.map(([, v], k) => v - b.full[k][1]);
  const up = d.filter((v) => v > 1e-9).length, dn = d.filter((v) => v < -1e-9).length;
  return { med: s.med - sb.med, p10: s.p10 - sb.p10, h1: s.h1 - sb.h1, h2: s.h2 - sb.h2, up, dn, n: d.length, fr: up / d.length, d, abs: s,
    txt: `ПФ Δмед ${sg(s.med - sb.med)} (${sb.med.toFixed(3)}→${s.med.toFixed(3)}) Δp10 ${sg(s.p10 - sb.p10)} h1 ${sg(s.h1 - sb.h1)} h2 ${sg(s.h2 - sb.h2)} лучше/хуже ${up}/${dn} из ${d.length}` };
}
// ---------- IRR (денежно-взвешенная доходность, годовая) ----------
function irr(flows, val, tEnd) { // flows — [[t, $ вложено]], val — стоимость в tEnd
  const f = (r) => { const lr = Math.log1p(r); let s = 0; for (const [t, a] of flows) s += a * Math.exp(lr * (tEnd - t) / 365); return s - val; };
  let lo = -0.99, hi = 50; if (f(lo) > 0) return lo; if (f(hi) < 0) return hi; // f растёт по r
  for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2;
}
// депозиты на портфеле: сигнал (S) против (U) той же суммы равномерно (= основа, стратегия однородна по деньгам) и (A) той же суммы заранее в резерв
// по старту: худший из сдвигов 0/1 отдельно для каждого способа; IRR — в том же сдвиге, что худший лог
const q_ = (a, p) => { const s = [...a].sort((x, y) => x - y); if (!s.length) return NaN; const k = (s.length - 1) * p, f = Math.floor(k); return s[f] + (s[Math.min(f + 1, s.length - 1)] - s[f]) * (k - f); };
function depStart(coins, pol, polA, base, t0, t1, lags = [0, 1]) {
  const W = { S: null, A: null, U: null };
  for (const lag of lags) {
    const s = PT.port(coins, C.mini, pol, { t0, t1, lag, flows: true }), a = PT.port(coins, C.mini, polA, { t0, t1, lag, flows: true }), u = PT.port(coins, C.mini, base, { t0, t1, lag, flows: true });
    if (!(s.inv > 0)) continue;
    const rows = { S: s, A: a, U: u };
    for (const k in rows) { const r = rows[k], m = Math.log(r.val / r.inv); if (!W[k] || m < W[k].m) W[k] = { m, irr: irr(r.flows, r.val, r.tEnd), r }; }
  }
  if (!W.S) return null;
  // свободные деньги: депозиты сигнала — всего, % вложенного, максимум за 365 дн (по потоку, сдвиг худшего)
  const s = W.S.r, dl = []; { const byT = new Map(); for (const [t, x] of s.flows) byT.set(t, (byT.get(t) || 0) + x); }
  return { mS: W.S.m, mA: W.A.m, mU: W.U.m, iS: W.S.irr, iA: W.A.irr, iU: W.U.irr, dep: s.dep, inv: s.inv, inv0: s.inv0, val: s.val, valA: W.A.r.val, valU: W.U.r.val };
}
// депозитные потоки отдельно (для «сколько свободных денег»): по дням t → $ депозитов (сдвиг 0)
function depFlows(coins, pol, t0, t1 = Infinity) { const D = []; const r = PT.port(coins, C.mini, pol, { t0, t1, lag: 0, flows: true }); const r0 = PT.port(coins, C.mini, BASE, { t0, t1, lag: 0, flows: true });
  const m = new Map(); for (const [t, x] of r.flows) m.set(t, (m.get(t) || 0) + x); for (const [t, x] of r0.flows) m.set(t, (m.get(t) || 0) - x); for (const [t, x] of m) if (x > 1e-6) D.push([t, x]); D.sort((a, b) => a[0] - b[0]);
  const uDay = coins.reduce((s, c) => s + c.w * 10, 0); return { D, uDay, tot: D.reduce((s, [, x]) => s + x, 0), inv0: r0.inv }; }
function maxWin(D, w = 365) { let mx = 0, s = 0, a = 0; for (let b = 0; b < D.length; b++) { s += D[b][1]; while (D[b][0] - D[a][0] >= w) { s -= D[a][1]; a++; } mx = Math.max(mx, s); } return mx; }
function pfDep(pol, o = {}) {
  const base = o.base || BASE, polA = { ...pol, dep: { cmpA: pol } }, coins = o.coins || PF.USER;
  const run = (ts, t1f) => ts.map((t) => depStart(coins, pol, polA, base, t, t1f)).filter(Boolean);
  const F = o.full === false ? [] : run(PF.SF, Infinity), H = o.h1 === false ? [] : run(PF.SH1, PF.H1END);
  const agg = (R) => { if (!R.length) return null; const dU = R.map((x) => x.mS - x.mU), dA = R.map((x) => x.mS - x.mA), iU = R.map((x) => x.iS - x.iU), iA = R.map((x) => x.iS - x.iA);
    const S = R.map((x) => x.mS), U = R.map((x) => x.mU), A = R.map((x) => x.mA);
    return { n: R.length, medU: q_(S, 0.5) - q_(U, 0.5), medA: q_(S, 0.5) - q_(A, 0.5), p10U: q_(S, 0.1) - q_(U, 0.1), p10A: q_(S, 0.1) - q_(A, 0.1),
      upU: dU.filter((v) => v > 1e-9).length, dnU: dU.filter((v) => v < -1e-9).length, upA: dA.filter((v) => v > 1e-9).length, dnA: dA.filter((v) => v < -1e-9).length,
      irrU: q_(iU, 0.5), irrA: q_(iA, 0.5), irrS: q_(R.map((x) => x.iS), 0.5), depPct: q_(R.map((x) => x.dep / x.inv0), 0.5) }; };
  const f = agg(F), h = agg(H);
  if (!f) return { f, h, txt: h ? `ПФ-деп h1: к U Δмед ${sg(h.medU)} к A ${sg(h.medA)} ΔIRR к U ${(100 * h.irrU).toFixed(2)} к A ${(100 * h.irrA).toFixed(2)} п.п.` : '' };
  const fd = depFlows(coins, pol, PF.SF[0]);
  const free = { tot: fd.tot / fd.uDay, y: maxWin(fd.D) / fd.uDay, n: fd.D.length }; // в днях взноса портфеля
  const txt = `ПФ-деп: к U Δмед ${sg(f.medU)} p10 ${sg(f.p10U)} ${f.upU}/${f.dnU} | к A Δмед ${sg(f.medA)} p10 ${sg(f.p10A)} ${f.upA}/${f.dnA} | ΔIRR к U ${(100 * f.irrU).toFixed(2)} п.п. к A ${(100 * f.irrA).toFixed(2)} п.п. (IRR ${(100 * f.irrS).toFixed(1)}%)` +
    (h ? ` | h1: к U ${sg(h.medU)} к A ${sg(h.medA)}` : '') + ` | депозит ${(100 * f.depPct).toFixed(0)}% вложенного, всего ${free.tot.toFixed(0)} дн взноса с 2018 (${free.n} дн), макс. за 365 дн ${free.y.toFixed(0)} дн`;
  if (!o.quiet) console.log(txt);
  return { f, h, free, txt, F };
}
// ---------- стенд ----------
function stand(nm, pol, o = {}) {
  const r = C.run(nm, o.S || C.mini, pol, { w: 40, quiet: true });
  const sx = B.strictG(r.RS); r.sx = sx; r.okx = !sx.length && r.dseg.all > 0 && r.n100 && r.n100.m > 0 && r.hv.h2 >= 0;
  return r;
}
function scr(nm, pol, o = {}) {
  const r = stand(nm, pol, o), { BS } = P.baseline();
  const dsel = L1(r.RS.sel.all.med) - L1(BS.sel.all.med);
  const p = o.nopf ? null : pf(pol, o);
  const line = `${nm.padEnd(o.w || 34)} подбор: отб ${sg(dsel)} h1 ${sg(r.hv.h1)} пф-h1 ${p ? sg(p.h1) : '—'} | доход ${sg(r.dseg.all)} (к${sg(r.dseg.big)} а${sg(r.dseg.alt)} м${sg(r.dseg.meme)}) стр.экз+50 ${r.sx.length ? '✗' : '✔'} 100н ${sg(r.n100.m)} ${r.n100.u}/${r.n100.d} h2 ${sg(r.hv.h2)}` +
    (p ? ` | ПФ ${sg(p.med)} p10 ${sg(p.p10)} ${p.up}/${p.dn}` : '') + (r.sx.length ? ' | ' + r.sx.slice(0, 3).join(',') : '');
  if (!o.quiet) console.log(line);
  return { r, p, dsel, tune: dsel + r.hv.h1, line };
}
// только подбор: Δ отбора + h1 стенда (+ h1 портфеля)
function tuneOnly(nm, pol, o = {}) {
  const r = stand(nm, pol, o), { BS } = P.baseline();
  const dsel = L1(r.RS.sel.all.med) - L1(BS.sel.all.med);
  let ph1 = null; if (o.pfh1 !== false) { const x = evalPort(PF.USER, { pol }), b = pfBase(BASE); ph1 = PF.summ(x).h1 - PF.summ(b).h1; }
  const line = `${nm.padEnd(o.w || 40)} подбор: отб ${sg(dsel)} h1 ${sg(r.hv.h1)}` + (ph1 != null ? ` пф-h1 ${sg(ph1)}` : '') + ` Σ ${sg(dsel + r.hv.h1 + (ph1 || 0))}`;
  if (!o.quiet) console.log(line);
  return { r, dsel, h1: r.hv.h1, ph1, tune: dsel + r.hv.h1 + (ph1 || 0), line };
}
// статистика займа по монетам набора (сдвиг 0): медиана по монетам займа и процентов к вложенному, ликвидации (изолированно по монете), мин. запас
function levStats(pol, groups = ['sel', 'ex', 'rnd', 'n100'], lag = 0) {
  const G = P.load(), b = [], pd = []; let liq = 0, nliq = 0, mn = Infinity, mnN = '', nb = 0, n = 0;
  for (const g of groups) for (const X of G[g]) { const r = P.edge(X, C.mini, lag, 'full', false, pol); if (!r.ls) continue; n++; b.push(r.ls.bor / r.inv0); pd.push(r.ls.paid / r.inv0); nb += r.ls.nb; if (r.ls.liq) { liq += r.ls.liq; nliq++; } if (r.ls.mn < mn) { mn = r.ls.mn; mnN = X.name; } }
  return { bor: q_(b, 0.5), paid: q_(pd, 0.5), nb, liq, nliq, mn, mnN, txt: `заём (медиана по монетам) ${(100 * q_(b, 0.5)).toFixed(0)}% вложенного, проценты ${(100 * q_(pd, 0.5)).toFixed(1)}%, займов ${nb}, ликвидаций (изол.) ${liq} у ${nliq} из ${n} монет, мин. запас ${mn.toFixed(2)} ${mnN}` };
}
module.exports = { ...B, B, CA, F75p, LOG, tee, setBase, base: () => BASE, PT, FAM, famOf, isU, size6, k6, LEV6, w1, W1, evalPort, pfBase, pf, irr, depStart, depFlows, maxWin, pfDep, stand, scr, tuneOnly, levStats, q_ };
