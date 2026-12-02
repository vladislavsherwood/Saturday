/* c10c, круги 4–9: правила разлоков поверх combo8 на монетах с расписанием (чистые, худший из сдвигов 0/1).
   Основа — combo8 = C.mini + политика POLU (c9n_lib: множитель combo7 + «У»). Новое правило — добавка к множителю (extra(ctx, f, a)) и/или pol.h1.trade (своя сделка).
   evalRule(имя, mk) → Δ лог-итога к combo8 по монетам (вся история, h1, h2), сводка по группам, без лучших монет, по монетам пользователя. */
const N = require('./c10c_lib.js');
const Z9 = require('./c9n_lib.js');
const { K, C, L, P, T } = N;
const E = (X, pol, part = 'full') => Math.min(P.edge(X, C.mini, 0, part, false, pol).e, P.edge(X, C.mini, 1, part, false, pol).e);
const lg = (e) => Math.log1p(e / 100);
const COINS = N.ALL.filter((X) => N.HAS(X) && !X.bad && X.name !== 'BTC');
const USER = ['ENA', 'PUMP', 'HYPE', 'LIT', 'PENGU'];
const BASE = {}; // кэш основы
function base(X) { if (!BASE[X.name]) BASE[X.name] = { f: lg(E(X, Z9.POLU)), h1: lg(E(X, Z9.POLU, 'h1')), h2: lg(E(X, Z9.POLU, 'h2')) }; return BASE[X.name]; }
// политика: extra — добавка множителя после UX; trade — своя сделка (h1.trade), state — новое состояние на прогон
function mkPol({ extra = null, trade = null, wickMult = null } = {}) {
  const p = Z9.pol(extra);
  if (trade) p.h1 = { trade };
  if (wickMult) p.c7_wick = wickMult;
  return p;
}
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const sg = (x, d = 3) => (isFinite(x) ? (x >= 0 ? '+' : '') + x.toFixed(d) : '—');
// окно «без эпизода»: правило выключено в окне (функция on(X, j) учитывает)
let OFF = null; const offOk = (X, j) => !OFF || !(X.ind.t[j] >= OFF[0] && X.ind.t[j] <= OFF[1]);
let FROM = null; const fromOk = (X, j) => !FROM || X.ind.t[j] >= FROM;
const ON = (X, j) => offOk(X, j) && fromOk(X, j);
function evalRule(nm, polF, { coins = COINS, quiet = false, parts = true } = {}) {
  const rows = [];
  for (const X of coins) {
    const b = base(X), pol = polF();
    const f = lg(E(X, pol)) - b.f;
    const h1 = parts ? lg(E(X, polF(), 'h1')) - b.h1 : 0, h2 = parts ? lg(E(X, polF(), 'h2')) - b.h2 : 0;
    rows.push({ nm: X.name, grp: X.grp, f, h1, h2 });
  }
  const d = rows.map((r) => r.f), srt = [...rows].sort((a, b) => b.f - a.f);
  const up = d.filter((x) => x > 1e-6).length, dn = d.filter((x) => x < -1e-6).length;
  const m = mean(d), m1 = mean(srt.slice(1).map((r) => r.f)), m2 = mean(srt.slice(2).map((r) => r.f));
  const g = (gs) => { const q = rows.filter((r) => gs.includes(r.grp)); return q.length ? `${sg(mean(q.map((r) => r.f)))}(${q.length})` : '—'; };
  const us = rows.filter((r) => USER.includes(r.nm));
  const o = { nm, m, up, dn, m1, m2, h1: mean(rows.map((r) => r.h1)), h2: mean(rows.map((r) => r.h2)), rows, user: us.reduce((s, r) => s + r.f, 0) };
  o.s = `${nm.padEnd(44)} Δ ${sg(m)} ${up}/${dn} без1 ${sg(m1)} без2 ${sg(m2)} | пол ${sg(o.h1)}/${sg(o.h2)} | стенд ${g(['sel', 'ex', 'rnd', 'n100', 'mine'])} bn ${g(['bn'])} | польз Σ ${sg(o.user)} [${us.map((r) => r.nm + ' ' + sg(r.f, 2)).join(' ')}] | лучшие ${srt.slice(0, 3).map((r) => r.nm + ' ' + sg(r.f, 2)).join(' ')} | худшие ${srt.slice(-3).map((r) => r.nm + ' ' + sg(r.f, 2)).join(' ')}`;
  if (!quiet) console.log(o.s);
  return o;
}
function setOff(w) { OFF = w ? [T(w[0]), T(w[1])] : null; }
function setFrom(d) { FROM = d ? T(d) : null; }
const EPS = Z9.EPS;
module.exports = { N, Z9, K, C, L, P, T, E, lg, COINS, USER, base, mkPol, evalRule, mean, sg, ON, setOff, setFrom, EPS };
