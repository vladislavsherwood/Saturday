/* c12: стенд поиска +10% к F75p (research/c12_journal.md). Поверх c11_lib (движок c11_px с pol.wickX, чистая выборка c10b 'drop').
   База сравнения — F75p (c11_cands.ALL.F75p = combo8 C.mini + POLU + две доп. лесенки фаз 1/2 ×0,75, protect):
   стенд — P.setBaseline(C.mini, F75p); портфель — pf(pol) к F75p; монеты — mine(pol) к F75p.
   Логи — scratchpad/c12/. */
const fs = require('fs');
// c12_px (= c11_px + pol.sc) подменяет c11_px (а через него panicx_sim) во всей цепочке стенда; без pol.sc считает ровно как c11_px
{ const Mod = require('module'), pth = require.resolve('./c11_px.js'); const m = new Mod(pth, module); m.filename = pth; m.loaded = true; m.exports = require('./c12_px.js'); require.cache[pth] = m; }
const B = require('./c11_lib.js');
const CA = require('./c11_cands.js');
const { C, P, N, PF, sg, L1 } = B;
const F75p = CA.ALL.F75p;
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c12/';
fs.mkdirSync(LOG, { recursive: true });
function tee(name) { const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
let BASE = F75p;
// основа стенда: C.mini + pol (по умолчанию F75p)
function setBase(pol = F75p) { BASE = pol; P.setBaseline(C.mini, pol); }
setBase(F75p);
// портфель пользователя на c12_port (= c11_port + pol.h1.trade/end); без них равен c11
const PT = require('./c12_port.js');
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
// монеты пользователя к основе (лог к DCA, худший сдвиг 0/1)
function mine(pol) { return B.MINEX().map((X) => { const a = B.EW(X, BASE), b = B.EW(X, pol); return { nm: X.name, a, b, d: L1(b) - L1(a) }; }); }
const mineTxt = B.mineTxt;
// компактная строка: подбор (Δ отбора, h1 стенда, h1 портфеля) | проверка | портфель (к основе)
// стенд с произвольным набором правил S (по умолчанию C.mini), строгая по экзамену и 50 сл.
function stand(nm, pol, o = {}) {
  const r = C.run(nm, o.S || C.mini, pol, { w: 40, quiet: true });
  const sx = B.strictG(r.RS); r.sx = sx; r.okx = !sx.length && r.dseg.all > 0 && r.n100 && r.n100.m > 0 && r.hv.h2 >= 0;
  r.line = r.s + ` || строгая экз+50: ${sx.length ? '✗ ' + sx.slice(0, 4).join(',') : '✔'}`;
  return r;
}
function scr(nm, pol, o = {}) {
  const r = stand(nm, pol, o), { BS } = P.baseline();
  const dsel = L1(r.RS.sel.all.med) - L1(BS.sel.all.med);
  const p = o.nopf ? null : pf(pol, o);
  const tune = dsel + r.hv.h1;
  const line = `${nm.padEnd(o.w || 34)} подбор: отб ${sg(dsel)} h1 ${sg(r.hv.h1)} пф-h1 ${p ? sg(p.h1) : '—'} | доход ${sg(r.dseg.all)} (к${sg(r.dseg.big)} а${sg(r.dseg.alt)} м${sg(r.dseg.meme)}) стр.экз+50 ${r.sx.length ? '✗' : '✔'} стр.отб ${r.w && /sel/.test(r.w) ? '✗' : '✔'} 100н ${sg(r.n100.m)} ${r.n100.u}/${r.n100.d} h2 ${sg(r.hv.h2)}` +
    (p ? ` | ПФ ${sg(p.med)} p10 ${sg(p.p10)} ${p.up}/${p.dn}` : '') + (r.sx.length ? ' | ' + r.sx.slice(0, 3).join(',') : '');
  if (!o.quiet) console.log(line);
  return { r, p, dsel, tune, line };
}
// только подбор: отбор + h1 стенда (без проверочных групп в строке) и h1 портфеля
function tuneOnly(nm, pol, o = {}) {
  const r = stand(nm, pol, o), { BS } = P.baseline();
  const dsel = L1(r.RS.sel.all.med) - L1(BS.sel.all.med);
  let ph1 = null; if (o.pfh1) { const x = evalPort(PF.USER, null, { pol, S: o.S || C.mini }), b = pfBase(BASE); ph1 = PF.summ(x).h1 - PF.summ(b).h1; }
  const line = `${nm.padEnd(o.w || 34)} подбор: отб ${sg(dsel)} h1 ${sg(r.hv.h1)}` + (ph1 != null ? ` пф-h1 ${sg(ph1)}` : '') + ` Σ ${sg(dsel + r.hv.h1)}`;
  if (!o.quiet) console.log(line);
  return { r, dsel, h1: r.hv.h1, ph1, tune: dsel + r.hv.h1, line };
}
module.exports = { ...B, B, CA, F75p, LOG, tee, setBase, stand, pf, pfBase, evalPort, PT, mine, mineTxt, scr, tuneOnly, base: () => BASE };
