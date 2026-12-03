/* c11: стенд поиска +10% к combo8 (research/c11_journal.md).
   Основа — combo8 (C.mini + POLU = список 169 + polW), чистая выборка (c10b_clean, mode 'drop').
   pv(o) — вариант политики: { wick: {...поля ловушки}, ...другие поля политики }.
   stand(nm, pol) — полный отчёт стенда (доход, строгая по группам/сегментам, 100 новых, половины, 81) + строгая только по экзамену и 50 сл.
   pf(pol) — портфель пользователя (c9n_pf, старты раз в 30 дн, худший сдвиг 0/1) к combo8: Δ медианы, p10, доля стартов лучше.
   Логи — scratchpad/c11/. */
const fs = require('fs');
// подмена panicx_sim.js своей копией c11_px.js (без новых полей политики — то же самое) для всей цепочки стенда
{ const Mod = require('module'), pth = require.resolve('./panicx_sim.js'); const m = new Mod(pth, module); m.filename = pth; m.loaded = true; m.exports = require('./c11_px.js'); require.cache[pth] = m; }
const N = require('./c9n_lib.js'), { L, C, P, K, T } = N;
const CL = require('./c10b_clean.js');
const CLEAN = CL.apply(L.G, { mode: 'drop' });
P.setBaseline(N.C8, C.polW);
const PF = require('./c9n_pf.js');
const Z = L.Z;
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c11/';
fs.mkdirSync(LOG, { recursive: true });
function tee(name) { const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
const POLU = N.POLU, W0 = POLU.wick;
const sg = (x) => (x >= 0 ? '+' : '') + x.toFixed(3);
const L1 = (e) => Math.log1p(e / 100);
// вариант политики поверх POLU
const pv = (o = {}) => { const { wick, ...rest } = o; return { ...POLU, ...rest, wick: wick === null ? undefined : { ...W0, ...(wick || {}) } }; };
const scl = (m, lv = W0.lv) => lv.map(([k, f]) => [k, +(f * m).toFixed(6)]);
// строгая только по группам gs (по умолчанию экзамен и 50 сл.), все сегменты
function strictG(RS, gs = ['ex', 'rnd']) {
  const { BS } = P.baseline(); const out = [];
  for (const s of Z.SEGS) for (const g of gs) {
    const x = RS[g][s], y = BS[g][s]; if (!x) continue;
    if (x.pos < y.pos) out.push(`${s}/${g}:плюс ${x.pos}<${y.pos}`);
    if (x.hpos < y.hpos) out.push(`${s}/${g}:пол ${x.hpos}<${y.hpos}`);
    if (x.hworst < y.hworst - 1e-9) out.push(`${s}/${g}:хп ${x.hworst.toFixed(1)}<${y.hworst.toFixed(1)}`);
    if (g !== 'rnd' && x.worst < y.worst - 1e-9) out.push(`${s}/${g}:худш ${x.worst.toFixed(1)}<${y.worst.toFixed(1)}`);
  }
  return out;
}
function stand(nm, pol, o = {}) {
  const r = C.run(nm, C.mini, pol, { w: o.w || 40, quiet: true });
  const sx = strictG(r.RS); r.sx = sx; r.okx = !sx.length && r.dseg.all > 0 && r.n100 && r.n100.m > 0 && r.hv.h2 >= 0;
  r.line = r.s + ` || строгая экз+50: ${sx.length ? '✗ ' + sx.slice(0, 4).join(',') : '✔'}`;
  if (!o.quiet) console.log(r.line);
  return r;
}
// портфель пользователя
// evalPort — копия c9n_pf.evalPort на c11_port (доход на резерв pol.h1.grow); без него равен c9n
const PT = require('./c11_port.js');
function evalPort(coins, mechF, { pol = POLU, S = C.mini, lags = [0, 1], h1 = true } = {}) {
  const one = (t0, t1) => { let w = Infinity; for (const lag of lags) { const r = PT.port(coins, S, pol, { t0, t1, lag, mech: mechF ? mechF() : null }); if (r.inv > 0) w = Math.min(w, Math.log(r.val / r.inv)); } return w; };
  const full = PF.SF.map((t) => [t, one(t, Infinity)]).filter(([, x]) => isFinite(x));
  const hh1 = h1 ? PF.SH1.map((t) => [t, one(t, PF.H1END)]).filter(([, x]) => isFinite(x)) : [];
  return { full, h1: hh1 };
}
// доход на резерв r годовых (постоянный)
const yieldPol = (pol, r = 0.07) => { const g = Math.pow(1 + r, 1 / 365); return { ...pol, h1: { grow: () => g } }; };
const PBM = new Map();
const pfBase = (base = POLU) => { if (!PBM.has(base)) PBM.set(base, evalPort(PF.USER, null, { pol: base })); return PBM.get(base); };
function pf(pol, o = {}) {
  const b = pfBase(o.base || POLU), sb = PF.summ(b), x = evalPort(o.coins || PF.USER, null, { pol, S: o.S || C.mini }), s = PF.summ(x);
  const d = x.full.map(([, v], k) => v - b.full[k][1]);
  const up = d.filter((v) => v > 1e-9).length, dn = d.filter((v) => v < -1e-9).length;
  const h1d = x.h1.map(([, v], k) => v - b.h1[k][1]);
  return { med: s.med - sb.med, p10: s.p10 - sb.p10, h1: s.h1 - sb.h1, h2: s.h2 - sb.h2, up, dn, n: d.length, fr: up / d.length, d, h1d, abs: s,
    txt: `портфель Δмед ${sg(s.med - sb.med)} (${sb.med.toFixed(3)}→${s.med.toFixed(3)}) Δp10 ${sg(s.p10 - sb.p10)} h1 ${sg(s.h1 - sb.h1)} h2 ${sg(s.h2 - sb.h2)} лучше/хуже ${up}/${dn} из ${d.length}` };
}
// монеты пользователя по отдельности: лог итога к DCA (худший сдвиг), Δ к combo8
const LIT = PF.LIT;
const MINEX = () => [...C.MINE.map((nm) => C.BY[nm]).filter(Boolean), LIT];
const EW = (X, pol, S = C.mini, part = 'full') => Math.min(P.edge(X, S, 0, part, false, pol).e, P.edge(X, S, 1, part, false, pol).e);
function mine(pol, S = C.mini) { return MINEX().map((X) => { const a = EW(X, POLU), b = EW(X, pol, S); return { nm: X.name, a, b, d: L1(b) - L1(a) }; }); }
const mineTxt = (m) => m.map((r) => `${r.nm} ${sg(r.d)}`).join(', ') + ` | Σ ${sg(m.reduce((s, r) => s + r.d, 0))}`;
// эпизоды
const EPS = N.EPS;
const inWin = (t, a, b) => t >= T(a) && t <= T(b);
module.exports = { evalPort, yieldPol, PT, N, L, C, P, K, T, Z, CL, CLEAN, PF, LOG, tee, POLU, W0, sg, L1, pv, scl, strictG, stand, pf, pfBase, mine, mineTxt, MINEX, EW, EPS, inWin, LIT };
// компактная строка: подбор (Δ отбора, h1 стенда, h1 портфеля) | проверка (доход, строгая экз+50, 100н, h2) | портфель (Δмед, p10, лучше)
function scr(nm, pol, o = {}) {
  const r = stand(nm, pol, { quiet: true }), { BS } = P.baseline();
  const dsel = L1(r.RS.sel.all.med) - L1(BS.sel.all.med);
  const p = o.nopf ? null : pf(pol, o);
  const tune = dsel + r.hv.h1;
  const line = `${nm.padEnd(o.w || 34)} подбор: отб ${sg(dsel)} h1 ${sg(r.hv.h1)} пф-h1 ${p ? sg(p.h1) : '—'} | доход ${sg(r.dseg.all)} (к${sg(r.dseg.big)} а${sg(r.dseg.alt)} м${sg(r.dseg.meme)}) стр.экз+50 ${r.sx.length ? '✗' : '✔'} стр.отб ${r.w && /sel/.test(r.w) ? '✗' : '✔'} 100н ${sg(r.n100.m)} ${r.n100.u}/${r.n100.d} h2 ${sg(r.hv.h2)}` +
    (p ? ` | ПФ ${sg(p.med)} p10 ${sg(p.p10)} ${p.up}/${p.dn}` : '') + (r.sx.length ? ' | ' + r.sx.slice(0, 3).join(',') : '');
  if (!o.quiet) console.log(line);
  return { r, p, dsel, tune, line };
}
module.exports.scr = scr;
