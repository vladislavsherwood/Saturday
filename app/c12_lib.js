/* c12: стенд поиска +10% к F75p (research/c12_journal.md). Поверх c11_lib (движок c11_px с pol.wickX, чистая выборка c10b 'drop').
   База сравнения — F75p (c11_cands.ALL.F75p = combo8 C.mini + POLU + две доп. лесенки фаз 1/2 ×0,75, protect):
   стенд — P.setBaseline(C.mini, F75p); портфель — pf(pol) к F75p; монеты — mine(pol) к F75p.
   Логи — scratchpad/c12/. */
const fs = require('fs');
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
const pf = (pol, o = {}) => B.pf(pol, { base: BASE, ...o });
// монеты пользователя к основе (лог к DCA, худший сдвиг 0/1)
function mine(pol) { return B.MINEX().map((X) => { const a = B.EW(X, BASE), b = B.EW(X, pol); return { nm: X.name, a, b, d: L1(b) - L1(a) }; }); }
const mineTxt = B.mineTxt;
// компактная строка: подбор (Δ отбора, h1 стенда, h1 портфеля) | проверка | портфель (к основе)
function scr(nm, pol, o = {}) {
  const r = B.stand(nm, pol, { quiet: true }), { BS } = P.baseline();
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
  const r = B.stand(nm, pol, { quiet: true }), { BS } = P.baseline();
  const dsel = L1(r.RS.sel.all.med) - L1(BS.sel.all.med);
  let ph1 = null; if (o.pfh1) { const x = B.evalPort(PF.USER, null, { pol }), b = B.pfBase(BASE); ph1 = PF.summ(x).h1 - PF.summ(b).h1; }
  const line = `${nm.padEnd(o.w || 34)} подбор: отб ${sg(dsel)} h1 ${sg(r.hv.h1)}` + (ph1 != null ? ` пф-h1 ${sg(ph1)}` : '') + ` Σ ${sg(dsel + r.hv.h1)}`;
  if (!o.quiet) console.log(line);
  return { r, dsel, h1: r.hv.h1, ph1, tune: dsel + r.hv.h1, line };
}
module.exports = { ...B, B, CA, F75p, LOG, tee, setBase, pf, mine, mineTxt, scr, tuneOnly, base: () => BASE };
