/* c18: предельная доходность добавочного депозита в стратегию (research/c18_journal.md, бриф research/brief_c18.md).
   Основа — combo8 с F75p (стенд c14: c14_lib / c14_px / c14_port, чистая выборка c10b 'drop'). Движок не меняется: используется PT.mk (c14_port) как есть.
   Депозит $D в календарный день t (решение по данным t−1, исполнение по закрытию t):
     res  — в резерв монеты до решения дня (тратит стратегия по своим правилам, как pol.dep mode 'res');
     buy  — сразу купить по закрытию t (дальше монеты живут по правилам стратегии: продажи → резерв → покупки);
     fast — в резерв, и в первый день покупки из резерва (a > 1) потратить весь резерв (вариант «в») ;
     uniN — те же $D равномерно за N дней как добавка ко взносу (DCA через стратегию с дня t).
   Отклик депозита — отдельный счёт с теми же правилами и нулевым взносом (стратегия линейна по деньгам, кроме min(резерв, заявка) лесенок;
   разница с точной «с депозитом − без» проверяется в круге 0). Отклик хранится как путь стоимости / D по неделям до 3 лет + точные 1/2/3 года и конец ряда.
   Корзина (портфель пользователя / набор): $D делится по весам между монетами, у которых есть цена в день t (возраст ≥ 60 дн); монета, ряд которой кончился, замораживается.
   Логи — scratchpad/c18/. */
const fs = require('fs');
const Q = require('./c14_lib.js');
const { C, P, PF, T, FAM, F75p } = Q; const PT = Q.PT;
const S = C.mini, POL = F75p, FEE = 0.001, UNIT = 10;
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c18/';
fs.mkdirSync(LOG, { recursive: true });
function tee(name) { const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
const G = P.load();
const BTC = C.BY.BTC, BI = new Map(); BTC.t.forEach((t, i) => BI.set(t, i));
const TEND = BTC.t[BTC.n - 1];
const day = (t) => (isFinite(t) ? new Date(t * 864e5).toISOString().slice(0, 10) : '—');
const H = [365, 730, 1095], WK = 7, NW = 157; // путь: d = 0, 7, …, 1092
// ---------- монеты: решения (a по дню данных j), семья правила, базовый прогон (резерв) ----------
const CI = new WeakMap();
function info(X) {
  let o = CI.get(X); if (o) return o;
  const R = PT.compile(X, S.rules), a = new Float64Array(X.n).fill(1), fam = new Array(X.n).fill(null);
  const m = PT.mk(X, S, 0, 0, POL);
  for (let i = 0; i < X.n; i++) { const pk = m.peek(); if (pk && pk.j >= 0) { a[pk.j] = pk.a; fam[pk.j] = pk.q >= 0 ? FAM.get(R[pk.q].r) || R[pk.q].r.f : null; } m.step(0); }
  o = { a, fam, base: {} }; CI.set(X, o); return o;
}
// базовый прогон со взносом UNIT с дня t0 (календарь): резерв / стоимость / вложено по дням
function base(X, t0 = T('2018-01-01'), lag = 0) {
  const I = info(X), key = t0 + ':' + lag; if (I.base[key]) return I.base[key];
  let i0 = Math.max(0, t0 - X.t[0]); const n = X.n, cash = new Float64Array(n).fill(NaN), val = new Float64Array(n).fill(NaN), inv = new Float64Array(n).fill(NaN);
  if (i0 < n) { const m = PT.mk(X, S, lag, i0, POL); for (let i = i0; i < n; i++) { m.step(UNIT); cash[i] = m.cash; val[i] = m.val; inv[i] = m.inv; } }
  return (I.base[key] = { cash, val, inv, i0 });
}
// a / семья на день исполнения i (данные i−1−lag)
const polFast = { ...POL, extra: (ctx) => { const e = POL.extra(ctx); return ctx.X._c18a && ctx.X._c18a[ctx.j] > 1 ? 1 : e; } };
// ---------- отклик депозита ----------
const RC = new WeakMap();
function resp(X, i0, mode = 'res', lag = 0) {
  let mm = RC.get(X); if (!mm) RC.set(X, (mm = new Map())); const key = i0 + ':' + mode + ':' + lag; let r = mm.get(key); if (r) return r;
  const D = 1000, n = X.n; let uniN = 0; if (/^uni/.test(mode)) uniN = +mode.slice(3);
  if (mode === 'fast' && !X._c18a) X._c18a = info(X).a;
  const inRes = mode === 'res' || mode === 'fast';
  const pol = mode === 'fast' ? { ...polFast, dep: { mode: 'res' } } : inRes ? { ...POL, dep: { mode: 'res' } } : POL;
  const m = PT.mk(X, S, lag, i0, pol, n, inRes ? D : 0);
  const path = new Float32Array(NW).fill(NaN), hv = new Float64Array(3).fill(NaN); let vEnd = NaN, dEnd = 0, mn = Infinity, dMin = 0;
  const mon = /^m12/.test(mode) ? mode.slice(3) : null; // m12res / m12buy — D/12 раз в 30 дн, 12 раз (в резерв до решения дня / купить по закрытию)
  for (let i = i0, d = 0; i < n; i++, d++) {
    if (mon === 'res' && d % 30 === 0 && d < 360) m.cash += D / 12;
    m.step(uniN && d < uniN ? D / uniN : 0);
    if (d === 0 && mode === 'buy') m.units += (D * (1 - FEE)) / X.c[i0];
    if (mon === 'buy' && d % 30 === 0 && d < 360) m.units += (D / 12 * (1 - FEE)) / X.c[i];
    const v = m.val / D;
    if (d <= 1092 && d % WK === 0) path[d / WK] = v;
    for (let k = 0; k < 3; k++) if (d === H[k]) hv[k] = v;
    if (d <= 1095 && v < mn) { mn = v; dMin = d; }
    vEnd = v; dEnd = d;
  }
  r = { path, hv, vEnd, dEnd, mn, dMin, uniN }; mm.set(key, r); return r;
}
// ---------- корзины ----------
const USER = PF.USER; // [{X, w}]
const SETS = { user: USER, sel: G.sel.map((X) => ({ X, w: 1 })), ex: G.ex.map((X) => ({ X, w: 1 })), rnd: G.rnd.map((X) => ({ X, w: 1 })), n100: G.n100.map((X) => ({ X, w: 1 })) };
const alive = (X, t, minAge = 60) => { const i = t - X.t[0]; return i >= minAge && i < X.n ? i : -1; };
// событие: корзина coins, день t, режим → путь корзины (стоимость / D), точные горизонты, конец; сравнения BTC / равные доли монет
function event(coins, t, mode = 'res', lag = 0, minAge = 60) {
  let W = 0; const parts = [];
  for (const { X, w } of coins) { const i = alive(X, t, minAge); if (i < 0) continue; parts.push({ X, w, i }); W += w; }
  if (!parts.length) return null;
  const path = new Float64Array(NW).fill(0), hv = [0, 0, 0], hold = [0, 0, 0], hpath = new Float64Array(NW).fill(0); let vEnd = 0;
  const ok = H.map((h) => t + h <= TEND), okW = Array.from({ length: NW }, (_, k) => t + k * WK <= TEND);
  for (const { X, w, i } of parts) {
    const r = resp(X, i, mode, lag), f = w / W, last = r.dEnd; // монета кончилась раньше — заморозка
    const at = (d) => (d <= last ? null : r.vEnd);
    for (let k = 0; k < NW; k++) { if (!okW[k]) continue; const d = k * WK; const v = d <= last ? r.path[k] : r.vEnd; path[k] += f * v; const pc = X.c[Math.min(X.n - 1, i + d)] / X.c[i]; hpath[k] += f * pc * (1 - FEE); }
    for (let k = 0; k < 3; k++) { if (!ok[k]) continue; const d = H[k]; hv[k] += f * (d <= last ? r.hv[k] : r.vEnd); hold[k] += f * (X.c[Math.min(X.n - 1, i + d)] / X.c[i]) * (1 - FEE); }
    vEnd += f * r.vEnd; void at;
  }
  const bi = BI.get(t), btc = H.map((h, k) => (ok[k] ? (BTC.c[bi + h] / BTC.c[bi]) * (1 - FEE) : NaN));
  const yEnd = (TEND - t) / 365, btcEnd = (BTC.c[BTC.n - 1] / BTC.c[bi]) * (1 - FEE);
  return { t, n: parts.length, path, hpath, hv: hv.map((v, k) => (ok[k] ? v : NaN)), hold: hold.map((v, k) => (ok[k] ? v : NaN)), btc, vEnd, yEnd, btcEnd, okW };
}
// ---------- IRR ----------
function irrFlows(flows, val, tEnd) { const f = (r) => { const lr = Math.log1p(r); let s = 0; for (const [t, a] of flows) s += a * Math.exp((lr * (tEnd - t)) / 365); return s - val; };
  let lo = -0.999, hi = 100; if (f(lo) > 0) return lo; if (f(hi) < 0) return hi; for (let k = 0; k < 90; k++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; }
// IRR депозита: разовый — (v)^(1/лет) − 1; uniN — по потоку D/N в день N дней
const IRRC = new Map();
function irrOf(v, days, uniN = 0) {
  if (!(v > 0)) return -1; if (!uniN) return Math.pow(v, 365 / days) - 1;
  if (uniN === 'm12') { const fl = []; for (let d = 0; d < 360 && d <= days; d += 30) fl.push([d, 1 / 12]); return irrFlows(fl, v, days); }
  const key = uniN + ':' + days; let fl = IRRC.get(key); if (!fl) { fl = []; for (let d = 0; d < Math.min(uniN, days + 1); d++) fl.push([d, 1 / uniN]); IRRC.set(key, fl); }
  return irrFlows(fl, v, days);
}
// ---------- статистика ----------
const qq = (a, p) => { const s = a.filter((x) => isFinite(x)).sort((x, y) => x - y); if (!s.length) return NaN; const k = (s.length - 1) * p, f = Math.floor(k); return s[f] + (s[Math.min(f + 1, s.length - 1)] - s[f]) * (k - f); };
const pct = (x) => (isFinite(x) ? (x >= 0 ? '+' : '') + (100 * x).toFixed(0) + '%' : '—');
// эпизоды: дни события с разрывами ≤ gap дней
function episodes(ts, gap = 60) { const E = []; for (const t of ts) { if (E.length && t - E[E.length - 1][E[E.length - 1].length - 1] <= gap) E[E.length - 1].push(t); else E.push([t]); } return E; }
// события корзины по условию cond(t) → массив событий; grid — шаг календаря
function events(coins, cond, { from = T('2018-01-01'), to = TEND, step = 3, mode = 'res', lag = 0, once = 0 } = {}) {
  const out = []; let last = -1e9;
  for (let t = from - ((from % step) + step) % step; t <= to; t += step) { if (t < from) continue; if (!cond(t)) continue; if (once && t - last < once) { continue; } last = t; const e = event(coins, t, mode, lag); if (e) out.push(e); }
  return out;
}
// сводка событий на горизонте k (0/1/2 = 1/2/3 года, 'end'): IRR медиана / p10 / доля потерь / худший; доля лучше BTC и равных долей; против 4%
function summ(E, k = 1, uniN = 0) {
  const R = E.filter((e) => (k === 'end' ? true : isFinite(e.hv[k])));
  if (!R.length) return { n: 0 };
  const days = (e) => (k === 'end' ? e.yEnd * 365 : H[k]);
  const v = R.map((e) => (k === 'end' ? e.vEnd : e.hv[k])), irr = R.map((e, n) => irrOf(v[n], days(e), uniN));
  const b = R.map((e) => (k === 'end' ? e.btcEnd : e.btc[k])), hd = R.map((e) => (k === 'end' ? NaN : e.hold[k]));
  const nb = v.filter((x, n) => x > b[n]).length, nh = v.filter((x, n) => isFinite(hd[n]) && x > hd[n]).length, nhv = hd.filter((x) => isFinite(x)).length;
  const p4 = irr.filter((x) => x > 0.04).length;
  const eps = episodes(R.map((e) => e.t));
  return { n: R.length, ne: eps.length, med: qq(irr, 0.5), p10: qq(irr, 0.1), loss: v.filter((x) => x < 1).length / R.length, worst: Math.min(...irr), worstV: Math.min(...v), worstT: R[v.indexOf(Math.min(...v))].t,
    mult: qq(v, 0.5), btcMed: qq(b.map((x, n) => irrOf(x, days(R[n]))), 0.5), holdMed: qq(hd.map((x, n) => irrOf(x, days(R[n]))), 0.5), fb: nb / R.length, fh: nhv ? nh / nhv : NaN, f4: p4 / R.length, irr, v, R };
}
const line = (s) => (s.n ? `n ${s.n} (эп ${s.ne}) IRR мед ${pct(s.med)} p10 ${pct(s.p10)} потерь ${(100 * s.loss).toFixed(0)}% худш ${pct(s.worst)} (×${s.worstV.toFixed(2)} ${day(s.worstT)}) | BTC мед ${pct(s.btcMed)} лучше BTC ${(100 * s.fb).toFixed(0)}% | равн.доли мед ${pct(s.holdMed)} лучше ${(100 * s.fh).toFixed(0)}% | >4% ${(100 * s.f4).toFixed(0)}%` : 'n 0');
// риск по пути (до 3 лет; у uniN — стоимость к уже внесённому): мин. стоимость / D, недель до безубытка после минимума (первый раз ≥ 1), доля путей, где ≥ 1 не вернулось за 3 года
function risk(E, uniN = 0) {
  const mins = [], be = [], dd = []; let never = 0, m = 0;
  for (const e of E) { const p = uniN ? e.path.map((v, k) => v / Math.min(1, (k * WK + 1) / uniN)) : e.path; let mn = Infinity, km = 0, last = 0; for (let k = 0; k < NW; k++) { if (!e.okW[k]) break; last = k; if (p[k] < mn) { mn = p[k]; km = k; } } if (last < 104) continue; m++;
    mins.push(mn); let kb = -1; if (mn >= 1) kb = 0; else for (let k = km; k <= last; k++) if (p[k] >= 1) { kb = k; break; } if (kb < 0) { never++; be.push(Infinity); } else be.push(kb * WK);
    let pk = -Infinity, md = 0; for (let k = 0; k <= last; k++) { pk = Math.max(pk, p[k]); md = Math.max(md, 1 - p[k] / pk); } dd.push(md); }
  return { n: m, minMed: qq(mins, 0.5), minP10: qq(mins, 0.1), minW: Math.min(...mins), beMed: qq(be, 0.5), beP90: qq(be, 0.9), never: never / m, ddMed: qq(dd, 0.5), ddP90: qq(dd, 0.9),
    txt: `риск (путь ≤ 3 лет, n ${m}): мин. стоимость/D мед ${qq(mins, 0.5).toFixed(2)} p10 ${qq(mins, 0.1).toFixed(2)} худш ${Math.min(...mins).toFixed(2)} | безубыток мед ${qq(be, 0.5)} дн p90 ${qq(be, 0.9)} дн, не вернулось за 3 г ${(100 * never / m).toFixed(0)}% | просадка добавки мед ${(100 * qq(dd, 0.5)).toFixed(0)}% p90 ${(100 * qq(dd, 0.9)).toFixed(0)}%` };
}
// ---------- рыночные условия (BTC, данные дня t−1) ----------
const bInd = (k, t) => { const i = BI.get(t - 1); return i == null ? NaN : BTC.ind[k][i]; };
const btcDD = (t) => bInd('btcath', t); // % ниже максимума
const btcSma = (t, w = 200) => bInd(w === 200 ? 'bsma200' : 'bsma50', t); // цена / SMA
const btcMvrv = (t) => bInd('mvrv', t), fng = (t) => bInd('fng', t);
// сигнал combo8 у монеты X в день t (решение по t−1): a > 1 и семья
const sigA = (X, t) => { const j = t - 1 - X.t[0]; return j >= 0 && j < X.n ? info(X).a[j] : NaN; };
const sigF = (X, t) => { const j = t - 1 - X.t[0]; return j >= 0 && j < X.n ? info(X).fam[j] : null; };
// резерв корзины по базовому прогону (старт t0): доля резерва в стоимости и резерв в днях взноса корзины
function reserve(coins, t, t0 = T('2018-01-01')) { let c = 0, v = 0, u = 0; for (const { X, w } of coins) { const i = t - 1 - X.t[0]; if (i < 0 || i >= X.n) continue; const b = base(X, t0); if (!isFinite(b.cash[i])) continue; c += w * b.cash[i]; v += w * b.val[i]; u += w * UNIT; } return { share: v > 0 ? c / v : NaN, days: u > 0 ? c / u : NaN }; }
module.exports = { Q, C, P, PF, T, FAM, POL, S, PT, LOG, tee, G, BTC, TEND, day, H, NW, WK, info, base, resp, SETS, USER, alive, event, events, irrOf, irrFlows, summ, line, risk, qq, pct, episodes, bInd, btcDD, btcSma, btcMvrv, fng, sigA, sigF, reserve };
// все события сетки корзины и режима (кэш в процессе): Map t → событие
const AEC = new Map();
function allEv(set, mode = 'res', lag = 0) { const key = set + ':' + mode + ':' + lag; if (AEC.has(key)) return AEC.get(key); const m = new Map(); for (const e of events(SETS[set], () => true, { mode, lag })) m.set(e.t, e); AEC.set(key, m); return m; }
// отбор событий по условию и окну дат
const pick = (M, cond, a = -Infinity, b = Infinity) => [...M.values()].filter((e) => e.t >= a && e.t < b && cond(e.t));
module.exports.allEv = allEv; module.exports.pick = pick;
// «местное» преимущество дней условия: лог(стоимость дня) − медиана лог(стоимости) дней БЕЗ условия в ±w дн (тот же горизонт; нужно ≥ 5 таких дней); по каждому дню условия
function local(M, cond, k = 1, w = 180, a = -Infinity, b = Infinity) {
  const all = [...M.values()].filter((x) => isFinite(x.hv[k])), d = [];
  for (const e of all) { if (e.t < a || e.t >= b || !cond(e.t)) continue; const loc = []; for (const x of all) if (Math.abs(x.t - e.t) <= w && !cond(x.t)) loc.push(Math.log(x.hv[k])); if (loc.length >= 5) d.push(Math.log(e.hv[k]) - qq(loc, 0.5)); }
  return { n: d.length, med: qq(d, 0.5), p10: qq(d, 0.1), up: d.filter((x) => x > 0).length / (d.length || 1), d };
}
module.exports.local = local;
