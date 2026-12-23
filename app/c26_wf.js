/* c26: подбор только по прошлому и склейка лет (круги 4–9). obj(P, Y) — цель подбора на данных до 1 декабря Y−1; tune(kind, Y, opt) → набор; stitched(sets) → функция решений. */
const Q = require('./c26_lib.js'); const { TH0, ACT0, MUL0, FAM, mk, dec, sim, UNIQ, USER, T, at0, cutN, stitch, portOf, wideOf, rng } = Q;
const YRS = [2020, 2021, 2022, 2023, 2024, 2025, 2026], GAP = 31;
// круглые пороги: ближайшее «круглое» к combo8 (правило: 5 / 10 / 50 для процентов и индексов, 0,05 для отношений) — вариант К
const RTH = { ...TH0, fng52: 50, usdtd: 7.5, usdt: 1.05, oi28: -30, oi8: -10, agoD: 45, up250: 250, up275: 300, up300: 300, hv1: 100, hv2: 150, euB: 1, euA: 550, volT: 100, k1t: -5, k4t: 5, dfT: 1, dfR: 0.95, ageG: 180 };
const K_ = mk({ th: RTH });
// сетки порогов (широкие, круглые)
const GR = { fng10: [5, 10, 15, 20], fng40: [20, 25, 30, 35, 40, 45], fng52: [40, 45, 50, 55, 60], usdtd: [4, 5, 6, 7, 8, 9, 99], usdt: [1, 1.05, 1.1, 1.15, 1.2, 1.3], usdtS: [1.1, 1.15, 1.2, 1.3, 1.4], othd: [15, 20, 25, 30, 35], oi28: [-15, -20, -25, -30, -35, -40], oi8: [-2, -5, -10, -15, -20], lsrH: [0.95, 1, 1.05], lsrL: [0.8, 0.85, 0.9, 0.95],
  btcr: [10, 15, 20, 25, 30, 40], fdD: [30, 60, 90], fdF: [10, 15, 20], mvrv: [0.8, 0.9, 1, 1.1, 1.2], fund: [0.5, 1, 1.5, 2, 3, 4], qtB: [5, 10, 15, 20], qtO: [0.5, 1, 1.5, 2, 3], topB: [5, 10, 15, 20, 25], topO: [0, 0.5, 1, 1.5, 2, 3], agoD: [15, 30, 45, 60, 90], pmpB: [0, 10, 20, 30, 40],
  up250: [100, 150, 200, 250, 300, 400], up275: [100, 150, 200, 250, 300, 400], up300: [100, 150, 200, 250, 300, 400], hv1: [80, 100, 120, 140], hv2: [100, 120, 150, 180], altF: [50, 60, 65, 70, 80], altO: [0, 0.5, 1, 1.5, 2, 3], euU: [0.8, 0.85, 0.9, 0.95], euA: [180, 365, 550, 730], euB: [0.5, 0.75, 1, 1.25],
  relT: [-30, -20, -15, -10, 0], corT: [0.4, 0.5, 0.6, 0.7, 0.8], volT: [60, 80, 100, 120], k1t: [-10, -5, -2], kvt: [100, 110, 120, 130, 150], kdt: [0.1, 0.2, 0.3, 0.4, 0.5], k4t: [1, 3, 5, 7], dfT: [0.94, 0.96, 0.98, 1], dfR: [0.9, 0.925, 0.95, 0.975], wk1: [0.15, 0.2, 0.25, 0.3, 0.35], wk2: [0.3, 0.35, 0.4, 0.45, 0.5], wk3: [0.5, 0.55, 0.6, 0.65, 0.7] };
const BUYG = [1.1, 1.25, 1.5, 1.75, 2], SELLG = [-0.05, -0.1, -0.2, -0.3, -0.4, -0.5, -0.7], MG = [1, 1.25, 1.5, 2];
const MK = ['rel', 'relMeme', 'cbFear', 'cbQt', 'cbTop', 'altTop', 'euphMeme', 'k1', 'hv1', 'hv2', 'kd', 'kde', 'k4', 'ux', 'boost'];
const NACT = ACT0.map((a, k) => (a > 1 ? 1.5 : a < 0 ? -0.2 : 1)), NMUL = { ...MUL0, ...Object.fromEntries(MK.map((k) => [k, 1])), kv: 0, w1: 0.2, w2: 0.2, w3: 0.2, wx: 0 };
const EV = { th: 0 };
const _c = new Map();
function trainSet(Y) { if (_c.has(Y)) return _c.get(Y); const end = T(Y + '-01-01') - GAP, o = []; for (const X of UNIQ) { const b = cutN(X, end - 1); if (b < 400) continue; const w = [0]; for (let y = 2016; y < Y; y++) { const a = at0(X, T(y + '-01-01')); if (a > 60 && b - a >= 365) w.push(a); } o.push({ X: b < X.n ? Object.assign(Object.create(null), X, { n: b }) : X, b, w }); } _c.set(Y, o); return o; }
function obj(P, Y, dc = dec) { EV.th++; const S = trainSet(Y); let s = 0; for (const { X, b, w } of S) { const D = dc(X, P); let z = 0; for (const a of w) { let m = Infinity; for (const lag of [0, 1]) { const r = sim(X, D, a, b, lag); m = Math.min(m, Math.log(r.v / r.dca)); } z += m; } s += z / w.length; } return s / S.length; }
const cp_ = (P) => ({ th: { ...P.th }, act: P.act.slice(), mul: { ...P.mul }, on: P.on.slice() });
function coord(P, Y, items, dc, passes = 2) { // items: [{ get, set, vals }]
  let cur = cp_(P), best = obj(cur, Y, dc); for (let ps = 0; ps < passes; ps++) { let ch = 0; for (const it of items) { let bv = it.get(cur), bb = best; for (const v of it.vals) { if (v === it.get(cur)) continue; const c = cp_(cur); it.set(c, v); const o = obj(c, Y, dc); if (o > bb + 1e-6) { bb = o; bv = v; } } if (bb > best + 1e-6) { it.set(cur, bv); best = bb; ch++; } } if (!ch) break; } return { P: cur, o: best }; }
const thI = (keys = Object.keys(GR)) => keys.map((k) => ({ get: (P) => P.th[k], set: (P, v) => { P.th[k] = v; }, vals: GR[k] }));
const actI = () => ACT0.map((a, k) => (a === 1 ? null : { get: (P) => P.act[k], set: (P, v) => { P.act[k] = v; }, vals: a > 1 ? BUYG : SELLG })).filter(Boolean);
const mulI = () => [...MK.map((k) => ({ get: (P) => P.mul[k], set: (P, v) => { P.mul[k] = v; }, vals: MG })), { get: (P) => P.mul.kv, set: (P, v) => { P.mul.kv = v; }, vals: [0, 1] }, ...['w1', 'w2', 'w3'].map((k) => ({ get: (P) => P.mul[k], set: (P, v) => { P.mul[k] = v; }, vals: [0, 0.1, 0.2, 0.3, 0.5] })), { get: (P) => P.mul.wx, set: (P, v) => { P.mul.wx = v; }, vals: [0, 0.5, 1] }];
function forward(P, Y, dc) { let cur = cp_(P); cur.on = cur.on.map(() => 0); let best = obj(cur, Y, dc); const order = []; for (;;) { let bk = -1, bb = best; for (let k = 0; k < 23; k++) { const c = cp_(cur); c.on[k] = c.on[k] ? 0 : 1; const o = obj(c, Y, dc); if (o > bb + 1e-6) { bb = o; bk = k; } } if (bk < 0) break; cur.on[bk] = cur.on[bk] ? 0 : 1; order.push(bk); best = bb; if (order.length > 40) break; } return { P: cur, o: best, order }; }
/* kind: E1 — пороги; E2 — доли и множители; E3 — состав правил; E4 — всё. start — свой старт порогов (для проверки зависимости от старта) */
function tune(kind, Y, { dc = dec, start = null } = {}) {
  const e0 = EV.th, blind = { ...RTH, usdtd: 99, ...(start || {}) }; let r;
  if (kind === 'E1') r = coord(mk({ th: blind }), Y, thI(), dc);
  else if (kind === 'E2') r = coord(mk({ act: NACT, mul: NMUL }), Y, [...actI(), ...mulI()], dc);
  else if (kind === 'E3') r = forward(mk(), Y, dc);
  else if (kind === 'E4') { r = forward(mk({ th: blind, act: NACT, mul: NMUL }), Y, dc); r = coord(r.P, Y, [...thI(), ...actI(), ...mulI()], dc, 2); const f = forward(r.P, Y, dc); if (f.o > r.o) r = coord(f.P, Y, [...thI(), ...actI(), ...mulI()], dc, 1); }
  return { P: r.P, o: r.o, ev: EV.th - e0, order: r.order };
}
const T0Y = (Y) => T(Y + '-01-01');
const list = (sets, first = K_) => [[-Infinity, first], ...YRS.map((Y) => [T0Y(Y), sets[Y]])];
const stitched = (sets, first = K_, dc = dec) => { const m = new Map(), l = list(sets, first); return (X) => { let d = m.get(X); if (!d) m.set(X, (d = stitch(X, l, dc))); return d; }; };
const fixed = (P, dc = dec) => { const m = new Map(); return (X) => { let d = m.get(X); if (!d) m.set(X, (d = dc(X, P))); return d; }; };
// К5: пять правил с круглыми порогами, без множителей и фитилей: страх < 50 продать 20%; доля USDT к норме > 1,05 и альты < 25 — половина резерва; BTC +20% — весь резерв; вершина — продать 50%; страх < 10 — четверть резерва
const K5 = (() => { const act = NACT.slice(); act[12] = -0.2; act[8] = 1.5; act[13] = 2; act[16] = -0.5; act[0] = 1.25; const on = ACT0.map(() => 0); for (const k of [0, 8, 12, 13, 16]) on[k] = 1; return mk({ th: { ...RTH, usdtd: 99 }, act, mul: { ...NMUL, w1: 0, w2: 0, w3: 0, def: 0 }, on }); })();
const HOLD = mk({ on: ACT0.map(() => 0), mul: { ...NMUL, w1: 0, w2: 0, w3: 0, def: 0 } });
// NAV портфеля по дням (один счёт со старта t0): доходность дня без влияния взносов
function nav(decF, { coins = USER, t0 = T('2018-01-01'), lag = 0 } = {}) {
  const t1 = Math.max(...coins.map(({ X }) => X.t[X.n - 1])), n = t1 - t0 + 1, V = new Float64Array(n), Dp = new Float64Array(n), C = new Float64Array(n), prev = new Float64Array(n);
  for (const { X, w } of coins) { const a = at0(X, t0); if (a >= X.n) continue; const rec = { v: new Float64Array(X.n), c: new Float64Array(X.n) }; sim(X, decF(X), a, X.n, lag, rec); let lv = 0; let i = a; for (let t = X.t[a]; t <= t1; t++) { let v = lv, d = 0, c = 0; if (i < X.n && X.t[i] === t) { v = rec.v[i]; c = rec.c[i]; d = 1; i++; } const k = t - t0; V[k] += w * v; Dp[k] += w * d; C[k] += w * c; prev[k] += w * lv; lv = v; } }
  const r = new Float64Array(n); for (let k = 1; k < n; k++) r[k] = prev[k] > 0 ? Math.log(Math.max(1e-9, (V[k] - Dp[k]) / prev[k])) : 0; return { t0, r, V, C };
}
module.exports = { ...Q, YRS, RTH, K_, K5, HOLD, GR, NACT, NMUL, EV, trainSet, obj, coord, forward, tune, list, stitched, fixed, nav, T0Y, thI, actI, mulI, cp_ };
