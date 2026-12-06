/* c20: увеличивать ПОКУПКИ, когда BTC ниже длинной скользящей средней (research/c20_journal.md, бриф research/brief_c20.md).
   Основа — «combo8 с F75p» (c11_cands.ALL.F75p), стенд c11 (чистая выборка c10b 'drop'), обёртка стенда — как c17_lib.
   Движок c20_px.js (= c11_px + pol.c20_base / c20_u / c20_cap) подменяет c11_px во всей цепочке; портфель — c20_port.js (= c11_port + те же поля). Без полей = c11.
   d(X, j) — отклонение цены от средней на день решения j (только прошлое, включая закрытие дня j): src 'btc' | 'coin', w — окно в днях, ma 'sma' | 'ema' | 'wsma' (средняя w/7 недельных закрытий по воскресеньям).
   bm(o) — политика «ниже средней → покупать больше» (деньги — только из резерва стратегии):
     условие: d < −x (и d ≥ −xMax, если задано); cross: D — только D дней после первого дня ниже −x (после ≥ 30 дн выше);
     kU — взнос × kU в дни без покупки правила (a = 1: нет правила / охрана), лишнее — из резерва; fB — в эти дни ещё доля fB резерва (act 1 + fB);
     kR — доля покупки правил (a > 1) × kR (fam: 'fng' | 'pan' | 'oi' | 'dly' | 'rev' | 'b60' — только эти); kW — лесенки (доли) × kW;
     g — градация: множители растут с глубиной: k → 1 + (k − 1) × min(gMax, (−d − x) / g + 1)... (см. код); cap — лимит расхода резерва в день (доля), cOnly — только ниже средней;
     kS — продажи страха (sFam) × kS ниже средней (0 — не продавать; sDca — тогда взнос в покупку); win — окно дат, где правка выключена. Логи — scratchpad/c20/. */
const fs = require('fs');
{ const Mod = require('module'), pth = require.resolve('./c11_px.js'); const m = new Mod(pth, module); m.filename = pth; m.loaded = true; m.exports = require('./c20_px.js'); require.cache[pth] = m; }
const B = require('./c11_lib.js');
const CA = require('./c11_cands.js');
const { C, P, PF, sg, L1, T, N } = B;
const F75p = CA.ALL.F75p;
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c20/';
fs.mkdirSync(LOG, { recursive: true });
function tee(name) { const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
let BASE = F75p;
function setBase(pol = F75p) { BASE = pol; P.setBaseline(C.mini, pol); }
setBase(F75p);
const PT = require('./c20_port.js');
function evalPort(coins, mechF, { pol = BASE, S = C.mini, lags = [0, 1], h1 = true, t1 = Infinity } = {}) {
  const one = (t0, tt) => { let w = Infinity; for (const lag of lags) { const r = PT.port(coins, S, pol, { t0, t1: tt, lag, mech: mechF ? mechF() : null }); if (r.inv > 0) w = Math.min(w, Math.log(r.val / r.inv)); } return w; };
  const full = PF.SF.map((t) => [t, one(t, t1)]).filter(([, x]) => isFinite(x));
  const hh1 = h1 ? PF.SH1.map((t) => [t, one(t, PF.H1END)]).filter(([, x]) => isFinite(x)) : [];
  return { full, h1: hh1 };
}
const PBM = new Map();
const pfBase = (base = BASE) => { if (!PBM.has(base)) PBM.set(base, evalPort(PF.USER, null, { pol: base })); return PBM.get(base); };
function pf(pol, o = {}) {
  const b = pfBase(o.base || BASE), sb = PF.summ(b), x = evalPort(o.coins || PF.USER, null, { pol, S: o.S || C.mini, h1: o.h1 !== false }), s = PF.summ(x);
  const d = x.full.map(([, v], k) => v - b.full[k][1]);
  const up = d.filter((v) => v > 1e-9).length, dn = d.filter((v) => v < -1e-9).length;
  return { med: s.med - sb.med, p10: s.p10 - sb.p10, h1: s.h1 - sb.h1, h2: s.h2 - sb.h2, up, dn, n: d.length, fr: up / d.length, d, abs: s, x,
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
  const x = evalPort(PF.USER, null, { pol, S: o.S || C.mini, h1: true }), b = pfBase(BASE); const ph1 = PF.summ(x).h1 - PF.summ(b).h1;
  const tune = dsel + r.hv.h1 + ph1;
  const line = `${nm.padEnd(o.w || 34)} подбор: отб ${sg(dsel)} h1 ${sg(r.hv.h1)} пф-h1 ${sg(ph1)} Σ ${sg(tune)}`;
  if (!o.quiet) console.log(line);
  return { r, dsel, h1: r.hv.h1, ph1, tune, line };
}

// ---------- отклонение от скользящей средней ----------
const K = N.K, T0 = K.T0, NT = K.NT;
const BTCC = Float64Array.from(K.BTC); for (let i = 1; i < NT; i++) if (!isFinite(BTCC[i]) && isFinite(BTCC[i - 1])) BTCC[i] = BTCC[i - 1];
function devOf(c, w, ma, t) { // c — ряд цен, t — дни календаря (для wsma); отклонение c / MA − 1 (MA включает текущий день), NaN, пока истории < w
  const n = c.length, o = new Float64Array(n).fill(NaN);
  if (ma === 'ema') { const al = 2 / (w + 1); let e = NaN, m = 0; for (let i = 0; i < n; i++) { const x = c[i]; if (!isFinite(x)) { m = 0; e = NaN; continue; } e = isFinite(e) ? e + al * (x - e) : x; m++; if (m >= w) o[i] = x / e - 1; } return o; }
  if (ma === 'wsma') { // средняя последних nw недельных закрытий (воскресенье UTC; день T: (T + 4) % 7 === 0 — воскресенье), текущая неделя — по последнему закрытию недели
    const nw = Math.round(w / 7), wk = []; for (let i = 0; i < n; i++) { const x = c[i]; if (!isFinite(x)) continue; if ((t[i] + 4) % 7 === 0) wk.push(x); if (wk.length >= nw) { let s = 0; for (let k = wk.length - nw; k < wk.length; k++) s += wk[k]; o[i] = x / (s / nw) - 1; } } return o; }
  let s = 0, m = 0; for (let i = 0; i < n; i++) { const x = c[i]; if (!isFinite(x)) { s = 0; m = 0; continue; } s += x; m++; if (m > w) { s -= c[i - w]; m = w; } if (m >= w) o[i] = x / (s / w) - 1; }
  return o;
}
const TCAL = Float64Array.from({ length: NT }, (_, i) => T0 + i);
const BDEV = new Map(); const bdev = (w, ma = 'sma') => { const k = w + ma; if (!BDEV.has(k)) BDEV.set(k, devOf(BTCC, w, ma, TCAL)); return BDEV.get(k); };
const DC = new WeakMap();
function dser(X, { src = 'btc', w = 350, ma = 'sma' } = {}) {
  let m = DC.get(X); if (!m) DC.set(X, (m = new Map())); const k = src + w + ma; if (m.has(k)) return m.get(k);
  let a; if (src === 'btc') { const cal = bdev(w, ma); a = Float64Array.from(X.ind.t, (t) => { const i = t - T0; return i >= 0 && i < NT ? cal[i] : NaN; }); } else a = devOf(X.c, w, ma, X.ind.t);
  m.set(k, a); return a;
}
// «впервые пересёк вниз»: день j в пределах D дней после первого дня d < −x (перед ним ≥ 30 дн подряд d ≥ −x)
function crossSer(d, x, D) { const o = new Uint8Array(d.length); let st = -1e9, above = 0; for (let i = 0; i < d.length; i++) { const v = d[i]; if (!isFinite(v)) { above = 0; continue; } if (v < -x) { if (above >= 30) st = i; above = 0; } else above++; if (v < -x && i - st < D) o[i] = 1; } return o; }
// семья правила покупки
function famOf(r, pan) { if (!r) return 'none'; if (r.f === 'rev') return 'rev'; if (r.f === 'b60') return 'b60'; if (r.f !== 'buy') return r.f;
  const c0 = r.conds[0].ind; if (c0 === 'fng') return 'fng'; if (c0 === 'dly20_100f') return 'dly'; if (c0 === 'oidd30') return 'oi'; return 'pan'; }
const A0 = F75p.c7_act;
function bm(o = {}) {
  const base = o.base || F75p, ca = base.c7_act || A0, so = { src: o.src || 'btc', w: o.w || 350, ma: o.ma || 'sma' }, x = o.x || 0;
  const wa = o.win ? T(o.win[0]) : null, wb = o.win ? T(o.win[1]) : null;
  const CR = new WeakMap(); const cr = (X) => { let v = CR.get(X); if (!v) CR.set(X, (v = crossSer(dser(X, so), x, o.cross))); return v; };
  // глубина-множитель: 0 — условие не выполнено; иначе ≥ 1 (градация g: 1 + (−d − x) / g, не больше gMax)
  const on = (X, j) => { if (j < 0) return 0; const t = X.ind.t[j]; if (wa != null && t >= wa && t <= wb) return 0;
    const d = dser(X, so)[j]; if (!isFinite(d) || !(d < -x)) return 0; if (o.xMax != null && d < -o.xMax) return 0; if (o.cross && !cr(X)[j]) return 0;
    return o.g ? Math.min(o.gMax || 3, 1 + (-d - x) / o.g) : 1; };
  const kk = (k, z) => 1 + (k - 1) * z; // множитель с градацией
  const pol = { ...base };
  if (o.kR != null && o.kR !== 1) pol.c7_act = (ctx) => { const a = ca(ctx); if (!(a > 1)) return a; if (o.fam && !o.fam.includes(famOf(ctx.r))) return a; const z = on(ctx.X, ctx.j); if (!z) return a; return Math.min(2, 1 + (a - 1) * kk(o.kR, z)); };
  if (o.kS != null && o.kS !== 1) { const c7 = pol.c7_act, sf = o.sFam || ['fear']; pol.c7_act = (ctx) => { const a = c7(ctx); if (!(a < 0) || !sf.includes(ctx.r.f)) return a; const z = on(ctx.X, ctx.j); if (!z) return a;
    const k = o.kS * 1; return k <= 0 ? (o.sDca ? 1 : 1e-6) : Math.max(-1, a * k); }; } // kS — продажи семей sFam (по умолчанию страх) × kS ниже средней; 0 — не продавать (sDca: взнос — в покупку, иначе в резерв)
  if (o.fB) { const c7 = pol.c7_act; pol.c7_act = (ctx) => { const a = c7(ctx); if (a !== 1) return a; const z = on(ctx.X, ctx.j); return z ? 1 + o.fB * z : a; };
    pol.c20_base = (ctx) => { const z = on(ctx.X, ctx.j); return z ? ctx.a + o.fB * z : ctx.a; }; }
  if (o.kU != null && o.kU !== 1) pol.c20_u = (ctx) => { if (!(ctx.a === 1) && !o.uAll) return 1; const z = on(ctx.X, ctx.j); return z ? kk(o.kU, z) : 1; };
  if (o.cap != null) pol.c20_cap = (ctx) => (o.cOnly && !on(ctx.X, ctx.j) ? Infinity : o.cap);
  if (o.kW != null && o.kW !== 1) { const mul = (X, j) => { const z = on(X, j); return z ? kk(o.kW, z) : 1; };
    pol.wick = { ...base.wick, mult: mul }; pol.wickX = base.wickX.map((w2) => ({ ...w2, mult: mul })); }
  return pol;
}
module.exports = { ...B, B, CA, F75p, LOG, tee, setBase, stand, pf, pfBase, evalPort, PT, mine, mineTxt, scr, tuneOnly, base: () => BASE, devOf, bdev, dser, bm, BTCC, A0, famOf, crossSer, T0, NT };
