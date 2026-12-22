/* c22: стенд поиска +10% к «combo8 + F75p» на свежих данных по 21.12.2026 (research/c22_journal.md).
   Данные — scratchpad/agent_data (пересобраны app/c22_data.py + app/c22_export.js), рыночные ряды — scratchpad/c22/dcache (подмена путей c22_data.js).
   Движок — c22_px.js (= c11_px + необязательные поля c22), портфель — c22_port.js (= c11_port + те же поля); без новых полей = c11.
   База сравнения — F75p (c11_cands.ALL.F75p): стенд P.setBaseline(C.mini, F75p), портфель pf(pol) к F75p, монеты mine(pol) к F75p. Логи — scratchpad/c22/. */
require('./c22_data.js');
const fs = require('fs');
{ const Mod = require('module'), pth = require.resolve('./c11_px.js'); const m = new Mod(pth, module); m.filename = pth; m.loaded = true; m.exports = require('./c22_px.js'); require.cache[pth] = m; }
const B = require('./c11_lib.js');
const CA = require('./c11_cands.js');
const { C, P, N, PF, sg, L1 } = B;
const F75p = CA.ALL.F75p;
const LOG = '/tmp/claude-0/s/340590105700/scratchpad/c22/';
fs.mkdirSync(LOG, { recursive: true });
function tee(name) { const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
let BASE = F75p;
function setBase(pol = F75p) { BASE = pol; P.setBaseline(C.mini, pol); }
setBase(F75p);
const PT = require('./c22_port.js');
function evalPort(coins, mechF, { pol = BASE, S = C.mini, lags = [0, 1], h1 = true, starts = PF.SF } = {}) {
  const one = (t0, t1) => { let w = Infinity; for (const lag of lags) { const r = PT.port(coins, S, pol, { t0, t1, lag, mech: mechF ? mechF() : null }); if (r.inv > 0) w = Math.min(w, Math.log(r.val / r.inv)); } return w; };
  const full = starts.map((t) => [t, one(t, Infinity)]).filter(([, x]) => isFinite(x));
  const hh1 = h1 ? PF.SH1.map((t) => [t, one(t, PF.H1END)]).filter(([, x]) => isFinite(x)) : [];
  return { full, h1: hh1 };
}
const PBM = new Map();
const pfBase = (base = BASE) => { if (!PBM.has(base)) PBM.set(base, evalPort(PF.USER, null, { pol: base })); return PBM.get(base); };
const q = PF.q;
function pf(pol, o = {}) {
  const b = pfBase(o.base || BASE), sb = PF.summ(b), x = evalPort(o.coins || PF.USER, o.mech || null, { pol, S: o.S || C.mini, h1: o.h1 !== false }), s = PF.summ(x);
  const d = x.full.map(([, v], k) => v - b.full[k][1]);
  const up = d.filter((v) => v > 1e-9).length, dn = d.filter((v) => v < -1e-9).length;
  // старты по третям (ранние / средние / поздние): Δ медианы
  const n3 = Math.ceil(d.length / 3), th = [0, 1, 2].map((k) => q(d.slice(k * n3, (k + 1) * n3), 0.5));
  return { med: s.med - sb.med, p10: s.p10 - sb.p10, h1: s.h1 - sb.h1, h2: s.h2 - sb.h2, up, dn, n: d.length, fr: up / d.length, d, abs: s, th,
    txt: `портфель Δмед ${sg(s.med - sb.med)} (${sb.med.toFixed(3)}→${s.med.toFixed(3)}) Δp10 ${sg(s.p10 - sb.p10)} h1 ${sg(s.h1 - sb.h1)} h2 ${sg(s.h2 - sb.h2)} лучше/хуже ${up}/${dn} из ${d.length} трети ${th.map(sg).join('/')}` };
}
function mine(pol) { return B.MINEX().map((X) => { const a = B.EW(X, BASE), b = B.EW(X, pol); return { nm: X.name, a, b, d: L1(b) - L1(a) }; }); }
const mineTxt = B.mineTxt;
function stand(nm, pol, o = {}) {
  const r = C.run(nm, o.S || C.mini, pol, { w: 40, quiet: true });
  const sx = B.strictG(r.RS); r.sx = sx; r.okx = !sx.length && r.dseg.all > 0 && r.n100 && r.n100.m > 0 && r.hv.h2 >= 0;
  r.line = r.s + ` || строгая экз+50: ${sx.length ? '✗ ' + sx.slice(0, 4).join(',') : '✔'}`;
  return r;
}
// строка: подбор (Δ отбора, h1 стенда, h1 портфеля) | проверка (доход, строгая экз+50, 100н, h2) | портфель (к основе)
function scr(nm, pol, o = {}) {
  const r = stand(nm, pol, o), { BS } = P.baseline();
  const dsel = L1(r.RS.sel.all.med) - L1(BS.sel.all.med);
  const p = o.nopf ? null : pf(pol, o);
  const tune = dsel + r.hv.h1 + (p ? p.h1 : 0);
  const line = `${nm.padEnd(o.w || 34)} подбор: отб ${sg(dsel)} h1 ${sg(r.hv.h1)} пф-h1 ${p ? sg(p.h1) : '—'} Σ ${sg(tune)} | доход ${sg(r.dseg.all)} (к${sg(r.dseg.big)} а${sg(r.dseg.alt)} м${sg(r.dseg.meme)}) стр.экз+50 ${r.sx.length ? '✗' : '✔'} стр.отб ${r.w && /sel/.test(r.w) ? '✗' : '✔'} 100н ${sg(r.n100.m)} ${r.n100.u}/${r.n100.d} h2 ${sg(r.hv.h2)}` +
    (p ? ` | ПФ ${sg(p.med)} p10 ${sg(p.p10)} ${p.up}/${p.dn} тр ${p.th.map(sg).join('/')}` : '') + (r.sx.length ? ' | ' + r.sx.slice(0, 3).join(',') : '');
  if (!o.quiet) console.log(line);
  return { r, p, dsel, tune, line };
}
// только подбор (без проверочных чисел в строке): отбор + h1 стенда + h1 портфеля (старты до 2021-07, конец 2021-12-31)
function tuneOnly(nm, pol, o = {}) {
  const r = stand(nm, pol, o), { BS } = P.baseline();
  const dsel = L1(r.RS.sel.all.med) - L1(BS.sel.all.med);
  const b = pfBase(BASE), x = evalPort(PF.USER, o.mech || null, { pol, S: o.S || C.mini, starts: [] }), ph1 = PF.summ({ full: [[0, 0]], h1: x.h1 }).h1 - PF.summ(b).h1;
  const tune = dsel + r.hv.h1 + ph1;
  const line = `${nm.padEnd(o.w || 34)} подбор: отб ${sg(dsel)} h1 ${sg(r.hv.h1)} пф-h1 ${sg(ph1)} Σ ${sg(tune)}`;
  if (!o.quiet) console.log(line);
  return { r, dsel, h1: r.hv.h1, ph1, tune, line };
}
module.exports = { ...B, B, CA, F75p, LOG, tee, setBase, stand, pf, pfBase, evalPort, PT, mine, mineTxt, scr, tuneOnly, base: () => BASE, q };
