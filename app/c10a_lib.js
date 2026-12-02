/* c10a: стенд «опционы как исполнение сигналов combo8» (research/c10a_journal.md).
   Монеты BTC/ETH/SOL (C.BY), основа — combo8-список + polW (c9n_lib), движок — c10a_sim.edge. Доход резерва — векселя по годам (TB, как h1_lib) у основы и вариантов.
   IV: ATM(i) — BTC/ETH: rA × DVOL (с 2021-03-24), раньше k × реализованная 30 дн монеты; SOL: kS × реализованная 30 дн (DVOL SOL нет) —
   коэффициенты из cache/c10a_opt.json (история сделок Deribit) и пересечения с DVOL; улыбка — IV/ATM по корзинам z (медиана по годам), срок — множитель ATM по сроку.
   Протокол: Δ лог итога к DCA против основы, худший из сдвигов 0/1; части full/h1/h2; без эпизода; без года; период DVOL; просадка. */
const fs = require('fs');
const N = require('./c9n_lib.js'); const { C, L, P, C8, T } = N;
const S = require('./c10a_sim.js');
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10a/';
function tee(name) { fs.mkdirSync(LOG, { recursive: true }); const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
const COINS = ['BTC', 'ETH', 'SOL'];
const XS = COINS.map((nm) => C.BY[nm]);
const day = (t) => new Date(t * 864e5).toISOString().slice(0, 10);
const year = (X, i) => +day(X.ind.t[i]).slice(0, 4);
// ---------- доход резерва ----------
const TB = { 2014: 0.03, 2015: 0.05, 2016: 0.32, 2017: 0.93, 2018: 1.94, 2019: 2.06, 2020: 0.36, 2021: 0.05, 2022: 2.02, 2023: 5.07, 2024: 4.97, 2025: 4.2, 2026: 3.9 };
// «USDT-Earn / Aave» (чувствительность; приблизительные средние ставки займа USDT по годам, выше векселей в 2020–21 и 2024)
const EARN = { 2014: 0, 2015: 0, 2016: 0, 2017: 2, 2018: 3, 2019: 4, 2020: 6, 2021: 8, 2022: 3, 2023: 4, 2024: 8, 2025: 5, 2026: 4 };
const yTB = (X, i) => (TB[year(X, i)] || 0) / 100 / 365, yEARN = (X, i) => (EARN[year(X, i)] || 0) / 100 / 365;
// ---------- данные опционов ----------
const OPT = fs.existsSync(__dirname + '/cache/c10a_opt.json') ? JSON.parse(fs.readFileSync(__dirname + '/cache/c10a_opt.json', 'utf8')) : null;
const rv30 = (X) => { const c = X.c, o = new Float64Array(X.n).fill(NaN); for (let i = 30; i < X.n; i++) { let s = 0; for (let k = i - 29; k <= i; k++) { const r = Math.log(c[k] / c[k - 1]); s += r * r; } o[i] = Math.sqrt((s / 30) * 365); } for (let i = 0; i < 30 && i < X.n; i++) o[i] = o[30] || 0.8; return o; };
for (const X of XS) X.ind.c10_rv30 = rv30(X);
/* параметры модели IV (уточняются в круге 1): rA — ATM/DVOL; k — ATM/RV30 там, где нет DVOL; smile — z → множитель; term — срок → множитель */
const IVP = { rA: 0.95, k: { BTC: 1.1, ETH: 1.05, SOL: 1.05 }, smile: null, flat: false, term: { 3: 1, 7: 1, 14: 1, 30: 1, 60: 1 } };
/* прокси IV там, где нет DVOL (круг 4): регрессия log ATM = b0 + b1·log RV7 + b2·log RV30 + b3·log RV90 + b4·log RV365 (обучена на BTC+ETH 2021+, ATM = rA × DVOL),
   «якорь» — последняя выборка сделок Deribit (ATM сделок дня, ≤ 14 дн назад): ATM(t) = прокси(t) × ATMвыб(s) / прокси(s). p.proxy = 'k' — прежняя k × RV30. */
const rvW = (X, w) => { const c = X.c, o = new Float64Array(X.n).fill(NaN); let s = 0; for (let i = 1; i < X.n; i++) { const r = Math.log(c[i] / c[i - 1]); s += r * r; if (i > w) { const q = Math.log(c[i - w] / c[i - w - 1]); s -= q * q; } if (i >= w) o[i] = Math.sqrt(Math.max(1e-6, (s / w) * 365)); } for (let i = 0; i < X.n; i++) if (!isFinite(o[i])) o[i] = NaN; return o; };
for (const X of XS) { X.ind.c10_rv7 = rvW(X, 7); X.ind.c10_rv90 = rvW(X, 90); X.ind.c10_rv365 = rvW(X, 365); }
const feat = (X, i) => { const I = X.ind, g = (a, b) => Math.log(isFinite(a[i]) ? a[i] : isFinite(b[i]) ? b[i] : I.c10_rv30[i]); return [1, g(I.c10_rv7, I.c10_rv30), Math.log(I.c10_rv30[i]), g(I.c10_rv90, I.c10_rv30), g(I.c10_rv365, I.c10_rv90)]; };
function ols(rows, ys) { const k = rows[0].length, M = Array.from({ length: k }, () => new Float64Array(k + 1)); for (let r = 0; r < rows.length; r++) for (let a = 0; a < k; a++) { for (let b = 0; b < k; b++) M[a][b] += rows[r][a] * rows[r][b]; M[a][k] += rows[r][a] * ys[r]; }
  for (let a = 0; a < k; a++) { let p = a; for (let r = a + 1; r < k; r++) if (Math.abs(M[r][a]) > Math.abs(M[p][a])) p = r; [M[a], M[p]] = [M[p], M[a]]; for (let r = 0; r < k; r++) if (r !== a) { const f = M[r][a] / M[a][a]; for (let c = a; c <= k; c++) M[r][c] -= f * M[a][c]; } }
  return Array.from({ length: k }, (_, a) => M[a][k] / M[a][a]); }
let BETA = null;
function fitProxy(p) { const rows = [], ys = []; for (const X of XS.slice(0, 2)) { const dv = X.name === 'BTC' ? X.ind.op_dv : X.ind.op_dve, r = (X.name === 'ETH' && p.rAE) || p.rA; for (let i = 400; i < X.n; i++) if (isFinite(dv[i]) && dv[i] > 0) { rows.push(feat(X, i)); ys.push(Math.log((r * dv[i]) / 100)); } } BETA = ols(rows, ys); return BETA; }
const proxyAt = (X, i) => Math.exp(feat(X, i).reduce((s, v, k) => s + v * BETA[k], 0));
function atmArr(X, p = IVP) {
  const I = X.ind, dv = X.name === 'BTC' ? I.op_dv : X.name === 'ETH' ? I.op_dve : null, o = new Float64Array(X.n);
  const smp = new Map(); if (p.anchor && OPT && OPT.atm[X.name]) for (const [d, a] of Object.entries(OPT.atm[X.name])) smp.set(T(d), a);
  let last = -1, ratio = 1;
  for (let i = 0; i < X.n; i++) {
    const v = dv ? dv[i] : NaN;
    if (isFinite(v) && v > 0) { o[i] = (((X.name === 'ETH' && p.rAE) || p.rA) * v) / 100; continue; }
    if (p.proxy === 'k' || !BETA) { o[i] = p.k[X.name] * I.c10_rv30[i]; continue; }
    const px = proxyAt(X, i);
    if (smp.has(I.t[i])) { last = i; ratio = smp.get(I.t[i]) / px; }
    o[i] = px * (last >= 0 && i - last <= 14 ? ratio : 1);
  }
  return o;
}
let ATM = new Map();
function setIV(p = {}) { Object.assign(IVP, p); if (IVP.proxy !== 'k' && IVP.rA) fitProxy(IVP); ATM = new Map(XS.map((X) => [X.name, atmArr(X)]));
  for (const X of XS) { const a = ATM.get(X.name), o = new Float64Array(X.n).fill(NaN); for (let i = 120; i < X.n; i++) { let b = 0, m = 0; for (let k = Math.max(0, i - 364); k <= i; k++) { m++; if (a[k] <= a[i]) b++; } o[i] = b / m; } X.ind.c10_ivp = o; } } // c10_ivp — перцентиль своей ATM IV за 365 дн
// семья правила combo8 (как c7: fam7) — для условий «только вершина/эйфория» и т. п.
const FAMC = new Map(); const famOf = (r) => { if (!FAMC.has(r)) FAMC.set(r, C.fam7(r)); return FAMC.get(r); };
const ZK = [-3.5, -2.75, -2.25, -1.75, -1.25, -0.75, -0.25, 0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.5];
function smileAt(z, sm) { if (!sm || IVP.flat) return 1; const zs = Math.max(ZK[0], Math.min(ZK[ZK.length - 1], z)); for (let k = 0; k < ZK.length - 1; k++) if (zs <= ZK[k + 1]) { const a = sm[k], b = sm[k + 1], w = (zs - ZK[k]) / (ZK[k + 1] - ZK[k]); return a + (b - a) * w; } return sm[sm.length - 1]; }
function termAt(d) { const ks = [3, 7, 14, 30, 60]; if (d <= 3) return IVP.term[3]; if (d >= 60) return IVP.term[60]; for (let k = 0; k < ks.length - 1; k++) if (d <= ks[k + 1]) { const w = (d - ks[k]) / (ks[k + 1] - ks[k]); return IVP.term[ks[k]] + (IVP.term[ks[k + 1]] - IVP.term[ks[k]]) * w; } return 1; }
const ivFn = (mult = 1) => (X, i, z, cp, d) => { const a = ATM.get(X.name)[i] * mult * termAt(d); return z === 0 ? a : a * smileAt(z, IVP.smile && IVP.smile[X.name]); };
const basis = (X, i) => { const b = X.ind.c8_basis[i]; return isFinite(b) ? Math.max(-0.1, Math.min(0.4, b / 100)) : 0.05; };
// спред (доля премии): таблица по |z| (заполняется в круге 1), × множитель
let SPR = { k: [0.5, 1.5, 2.5, 3.5], v: [0.03, 0.05, 0.08, 0.12] };
const sprFn = (mult = 1) => (z) => { const a = Math.abs(z); let v = SPR.v[SPR.v.length - 1]; for (let k = 0; k < SPR.k.length; k++) if (a <= SPR.k[k]) { v = SPR.v[k]; break; } return Math.min(0.9, v * mult); };
const PRICE = { central: { iv: 1, spr: 1 }, cons: { iv: 0.9, spr: 2 } };
function mkOpt(o = {}, pr = 'central') { const P_ = PRICE[pr || 'central'] || pr; return { iv: ivFn(P_.iv), spr: sprFn(P_.spr), basis, y: yTB, ...o }; }
// ---------- прогоны ----------
const pol = C.polW;
const run1 = (X, lag, part, opt, rec) => S.edge(X, C8, lag, part, pol, opt, rec).lg;
const worst = (X, part, opt) => Math.min(run1(X, 0, part, opt), run1(X, 1, part, opt));
const BASE = new Map();
function base(X, part, y = 'tb', from = null) { const k = X.name + part + y + (from ? 'f' + from(X) : ''); if (!BASE.has(k)) BASE.set(k, worst(X, part, { y: y === 'tb' ? yTB : y === 'earn' ? yEARN : null, from })); return BASE.get(k); }
// Δ лог к основе по монетам (сдвиги — худший у каждой стороны отдельно, как в стенде)
function delta(opt, parts = ['full', 'h1', 'h2'], y = 'tb') { const o = {}; for (const X of XS) { o[X.name] = {}; for (const pt of parts) o[X.name][pt] = worst(X, pt, opt) - base(X, pt, y, opt.from); } return o; }
const W = (a, b) => [T(a), T(b)];
const EPS = { '2020-03': W('2020-02-20', '2020-04-30'), '2021-05': W('2021-04-15', '2021-07-31'), '2022': W('2022-01-01', '2022-12-31'), '2024-08': W('2024-07-20', '2024-09-15'), '2025-10': W('2025-10-01', '2025-11-30'), '2026': W('2026-01-01', '2026-12-31') };
const offWin = ([a, b]) => (X, i) => X.ind.t[i] >= a && X.ind.t[i] <= b;
const fromDate = (s) => (X) => { const t = T(s); let i = 0; while (i < X.n && X.ind.t[i] < t) i++; return i; };
// просадка счёта (сдвиг 0, вся история): (кэш + залог + монеты − обязательства) от максимума
function dd(X, opt) { const D = { tr: [] }; S.edge(X, C8, 0, 'full', pol, opt, D); let pk = 0, m = 0; for (const [i, c, l, u, lb] of D.tr) { const v = c + l + u * X.c[i] - (lb || 0); pk = Math.max(pk, v); if (pk > 0) m = Math.max(m, 1 - v / pk); } return { dd: m, D }; }
const f3 = (x) => (x >= 0 ? '+' : '') + x.toFixed(3);
function line(nm, d) { const m = (pt) => COINS.reduce((s, c) => s + d[c][pt], 0) / COINS.length; return `${nm.padEnd(34)} ${COINS.map((c) => `${c} ${f3(d[c].full)}`).join(' ')} | ср ${f3(m('full'))} | h1 ${COINS.map((c) => f3(d[c].h1)).join(' ')} | h2 ${COINS.map((c) => f3(d[c].h2)).join(' ')}`; }
const mean = (d, pt = 'full') => COINS.reduce((s, c) => s + d[c][pt], 0) / COINS.length;
setIV();
module.exports = { proxyAt, getBeta: () => BETA, famOf, N, C, L, P, C8, T, S, LOG, tee, COINS, XS, day, year, TB, EARN, yTB, yEARN, OPT, IVP, setIV, ATM: () => ATM, ivFn, sprFn, basis, mkOpt, PRICE, run1, worst, base, delta, EPS, offWin, fromDate, dd, f3, line, mean, pol, setSPR: (s) => (SPR = s), getSPR: () => SPR, smileAt, ZK };

// ---------- круг 8: любая монета (опционов нет — IV = регрессионное прокси без якоря, улыбка BTC; помечено как модель) ----------
function prep(X) {
  if (ATM.has(X.name) && X.ind.c10_ivp) return X;
  X.ind.c10_rv30 = rv30(X); X.ind.c10_rv7 = rvW(X, 7); X.ind.c10_rv90 = rvW(X, 90); X.ind.c10_rv365 = rvW(X, 365);
  const o = new Float64Array(X.n); for (let i = 0; i < X.n; i++) o[i] = BETA ? proxyAt(X, i) : 1.1 * X.ind.c10_rv30[i]; ATM.set(X.name, o);
  if (IVP.smile && !IVP.smile[X.name]) IVP.smile[X.name] = IVP.smile.BTC;
  const p = new Float64Array(X.n).fill(NaN); for (let i = 120; i < X.n; i++) { let b = 0, m = 0; for (let k = Math.max(0, i - 364); k <= i; k++) { m++; if (o[k] <= o[i]) b++; } p[i] = b / m; } X.ind.c10_ivp = p;
  return X;
}
function deltaX(opt, Xs, parts = ['full', 'h1', 'h2']) { const o = {}; for (const X of Xs) { prep(X); o[X.name] = {}; for (const pt of parts) o[X.name][pt] = worst(X, pt, opt) - base(X, pt, 'tb', opt.from); } return o; }
module.exports.prep = prep; module.exports.deltaX = deltaX;
