/* c8: 10 кругов улучшения combo7 (черновик found/combo7-draft.json, 151 правило) способами, которых ещё не было (research/c8_journal.md).
   Стенд — c7_lib.js (op_lib → au_lib → r4_lib / panicx_sim). Основа сравнения — черновик combo7 списком правил (C7_BASE=combo7-draft.json, ставится здесь).
   Форма «23 правила + множитель»: C.mini + C.polM2({ k4: 0, extra }) — базовая добавка BASEX = К-D на эйфорию (не крупные, перцентиль DVOL < 0,3 → ×2)
   + «К4 и цикл» (страх ×1,5 при золоте +3% за 30 дн и возрасте > 365; у крупных — только если MVRV BTC за 180 дн не был < 1). Проверка равенства — eqCheck().
   Новые индикаторы (рынок, календарь UTC, перенос вперёд, только прошлое; NaN → условие ложно), cache/c8_mkt.json (python3 c8_data.py):
     c8_exr30 / c8_exr90 — резервы BTC на биржах (CoinMetrics SplyExNtv) за 30/90 дн, %; c8_exsh — доля предложения на биржах, %;
     c8_nf7 / c8_nf30 — чистый приток BTC на биржи за 7/30 дн, % резервов бирж; c8_eexr30 — резервы ETH на биржах за 30 дн, %;
     c8_puell — Puell multiple (выпуск BTC в $ за день / его средняя за 365 дн); c8_hr — лента хешрейта (SMA30 / SMA60 хешрейта);
     c8_st7 / c8_st30 / c8_st90 — эмиссия стейблов USDT + USDC (капитализация) за 7/30/90 дн, %;
     c8_basis — годовой базис квартального фьючерса Deribit к перпетуалу Deribit (ближайший с ≥ 30 дн до экспирации; с 2018-08), %; c8_basis7 — средняя 7 дн; c8_bp — перцентиль c8_basis7 за 365 дн;
     c8_sopr, c8_sopr7 — SOPR BTC и средняя 7 дн (bitcoin-data.com, только с 2022-12 — короткая история);
     c8_br50 / c8_br200 — ширина нашей выборки: доля монет выше SMA50 / SMA200 (монеты с ≥ 60 / 210 дн истории), 0…1;
     c8_disp — дисперсия альтов: межмонетное ст. откл. 30-дн. лог-доходностей (без BTC), c8_dispr — к её средней за 365 дн;
     c8_corr — средняя корреляция 30 дн доходностей монет с BTC (корреляционный режим).
   Логи — scratchpad/c8/. Использование: const K = require('./c8_lib.js'); K.run('имя', K.pol(extra)). */
process.env.C7_BASE = process.env.C7_BASE || 'combo7-draft.json';
const fs = require('fs');
const C = require('./c7_lib.js');
const { O, L, P, T } = C;
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c8/';
function tee(name) { fs.mkdirSync(LOG, { recursive: true }); const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
C.O.base('c7');

// ---------- основа: черновик combo7 как мини + множитель ----------
const KDE = (ctx, f, a) => { const I = ctx.X.ind, j = ctx.j; return f === 'euph' && I.isbig[j] < 0.5 && I.op_dvp[j] < 0.3 ? C.sellAct(a, 2) : a; };
const K4C = (ctx, f, a) => { const I = ctx.X.ind, j = ctx.j; return f === 'fear' && I.au_r30[j] > 3 && I.age[j] > 365 && (!(I.isbig[j] > 0.5) || !(I.k4_mvmin180[j] < 1)) ? C.sellAct(a, 1.5) : a; };
const BASEX = (ctx, f, a) => K4C(ctx, f, KDE(ctx, f, a));
// политика: основа + новая добавка extra(ctx, f, a) (после всех множителей основы); o — опции polM2 (wick и т. п. через over)
const pol = (extra, o = {}, over = {}) => ({ ...C.polM2({ k4: 0, ...o, extra: extra ? (ctx, f, a) => extra(ctx, f, BASEX(ctx, f, a)) : BASEX }), ...over });
const POL0 = pol(null);
function eqCheck(groups = ['sel', 'ex', 'rnd', 'n100', 'mine']) {
  let mx = 0; for (const g of groups) for (const X of L.G[g]) for (const lag of [0, 1]) { const a = P.edge(X, C.S7, lag, 'full', false, C.polW).e, b = P.edge(X, C.mini, lag, 'full', false, POL0).e; mx = Math.max(mx, Math.abs(Math.log1p(a / 100) - Math.log1p(b / 100))); }
  return mx;
}

// ---------- новые ряды на календаре ----------
const D = JSON.parse(fs.readFileSync(__dirname + '/cache/c8_mkt.json', 'utf8'));
const T0 = T('2013-01-01'), NT = T('2027-01-01') - T0;
const calOf = (obj) => { const a = new Float64Array(NT).fill(NaN); const ks = Object.keys(obj).sort(); let k = 0, last = NaN; const tt = ks.map(T); for (let i = 0; i < NT; i++) { while (k < ks.length && tt[k] <= T0 + i) { last = obj[ks[k]]; k++; } a[i] = last; } return a; };
const pctChg = (a, d) => Float64Array.from(a, (x, i) => (i >= d && isFinite(a[i - d]) && a[i - d] > 0 ? (x / a[i - d] - 1) * 100 : NaN));
const smaC = (a, w) => { const o = new Float64Array(a.length).fill(NaN); let s = 0, m = 0; for (let i = 0; i < a.length; i++) { if (isFinite(a[i])) { s += a[i]; m++; } if (i >= w && isFinite(a[i - w])) { s -= a[i - w]; m--; } if (i >= w - 1 && m === w) o[i] = s / w; } return o; };
const sumC = (a, w) => { const o = new Float64Array(a.length).fill(NaN); for (let i = w - 1; i < a.length; i++) { let s = 0, ok = true; for (let k = i - w + 1; k <= i; k++) { if (!isFinite(a[k])) { ok = false; break; } s += a[k]; } if (ok) o[i] = s; } return o; };
const pctile = (a, w) => Float64Array.from(a, (x, i) => { if (i < w - 1 || !isFinite(x)) return NaN; let b = 0, m = 0; for (let k = i - w + 1; k <= i; k++) if (isFinite(a[k])) { m++; if (a[k] <= x) b++; } return m >= w * 0.8 ? b / m : NaN; });
const M = {};
{ const b = D.cm.btc, ex = calOf(b.SplyExNtv), sp = calOf(b.SplyCur), fin = calOf(b.FlowInExNtv), fout = calOf(b.FlowOutExNtv), iss = calOf(b.IssTotUSD), hr = calOf(b.HashRate);
  M.c8_exr30 = pctChg(ex, 30); M.c8_exr90 = pctChg(ex, 90); M.c8_exsh = Float64Array.from(ex, (x, i) => (x / sp[i]) * 100);
  const nf = Float64Array.from(fin, (x, i) => x - fout[i]); const nf7 = sumC(nf, 7), nf30 = sumC(nf, 30);
  M.c8_nf7 = Float64Array.from(nf7, (x, i) => (x / ex[i]) * 100); M.c8_nf30 = Float64Array.from(nf30, (x, i) => (x / ex[i]) * 100);
  const im = smaC(iss, 365); M.c8_puell = Float64Array.from(iss, (x, i) => x / im[i]);
  const h30 = smaC(hr, 30), h60 = smaC(hr, 60); M.c8_hr = Float64Array.from(h30, (x, i) => x / h60[i]);
  const e = D.cm.eth, eex = calOf(e.SplyExNtv); M.c8_eexr30 = pctChg(eex, 30);
  const ut = calOf(D.cm.usdt.SplyCur), uc = calOf(D.cm.usdc.SplyCur), st = Float64Array.from(ut, (x, i) => x + (isFinite(uc[i]) ? uc[i] : 0));
  M.c8_st7 = pctChg(st, 7); M.c8_st30 = pctChg(st, 30); M.c8_st90 = pctChg(st, 90); }
// календарь BTC (закрытие) из страницы монет
const BTC = new Float64Array(NT).fill(NaN); { const X = C.BY.BTC; for (let i = 0; i < X.n; i++) { const k = X.ind.t[i] - T0; if (k >= 0 && k < NT) BTC[k] = X.c[i]; } }
// базис квартального фьючерса Deribit к перпетуалу Deribit (одно время закрытия 08:00 UTC, дата — день закрытия): ближайший контракт с ≥ 30 дн до экспирации, годовой, %;
// c8_basis7 — средняя за 7 дн, c8_bp — перцентиль c8_basis7 за 365 дн (с 2018-08: перп Deribit)
{ const Q = Object.values(D.drb).map((q) => ({ e: T(q.exp), m: new Map(q.d.map((d, i) => [T(d), q.c[i]])) })).sort((a, b) => a.e - b.e);
  const pm = new Map(D.perp.d.map((d, i) => [T(d), D.perp.c[i]]));
  const bs = new Float64Array(NT).fill(NaN);
  for (let i = 0; i < NT; i++) { const t = T0 + i, s = pm.get(t); if (!(s > 0)) continue; for (const q of Q) { const dte = q.e - t; if (dte < 30) continue; const f = q.m.get(t); if (f == null) continue; bs[i] = (Math.pow(f / s, 365 / dte) - 1) * 100; break; } }
  for (let i = 1; i < NT; i++) if (!isFinite(bs[i]) && T0 + i < T('2026-12-02')) { let g = 1; while (g < 4 && !isFinite(bs[i - g])) g++; if (g < 4) bs[i] = bs[i - g]; }
  M.c8_basis = bs; const b7 = smaC(bs, 7); M.c8_basis7 = b7; M.c8_bp = pctile(b7, 365); }
{ const so = calOf(D.sopr || {}); for (let i = 0; i < NT; i++) if (T0 + i < T('2022-12-01')) so[i] = NaN; M.c8_sopr = so; M.c8_sopr7 = smaC(so, 7); }
// ширина и дисперсия нашей выборки (все монеты всех групп, без повторов)
{ const U = []; const seen = new Set(); for (const g in L.G) for (const X of L.G[g]) if (!seen.has(X.name)) { seen.add(X.name); U.push(X); }
  const n50 = new Float64Array(NT), a50 = new Float64Array(NT), n200 = new Float64Array(NT), a200 = new Float64Array(NT);
  const R30 = []; // по монетам: календарная 30-дн. лог-доходность
  for (const X of U) { const c = X.c, t = X.ind.t; let s50 = 0, s200 = 0; const r = new Float64Array(NT).fill(NaN);
    for (let i = 0; i < X.n; i++) { s50 += c[i]; s200 += c[i]; if (i >= 50) s50 -= c[i - 50]; if (i >= 200) s200 -= c[i - 200]; const k = t[i] - T0; if (k < 0 || k >= NT) continue;
      if (i >= 59) { n50[k]++; if (c[i] > s50 / 50) a50[k]++; } if (i >= 209) { n200[k]++; if (c[i] > s200 / 200) a200[k]++; }
      if (i >= 30 && X.name !== 'BTC') r[k] = Math.log(c[i] / c[i - 30]); }
    R30.push(r); }
  M.c8_br50 = Float64Array.from(n50, (x, i) => (x >= 10 ? a50[i] / x : NaN)); M.c8_br200 = Float64Array.from(n200, (x, i) => (x >= 10 ? a200[i] / x : NaN));
  const disp = new Float64Array(NT).fill(NaN); for (let i = 0; i < NT; i++) { let s = 0, s2 = 0, m = 0; for (const r of R30) { const v = r[i]; if (isFinite(v)) { s += v; s2 += v * v; m++; } } if (m >= 10) disp[i] = Math.sqrt(Math.max(0, s2 / m - (s / m) ** 2)); }
  M.c8_disp = disp; const dm = smaC(disp, 365); M.c8_dispr = Float64Array.from(disp, (x, i) => x / dm[i]);
  // средняя корреляция 30 дн с BTC — из индикатора corr90 нет календаря; считаем по дневным доходностям
  const B1 = Float64Array.from(BTC, (x, i) => (i && isFinite(x) && isFinite(BTC[i - 1]) ? Math.log(x / BTC[i - 1]) : NaN));
  const cs = new Float64Array(NT), cn = new Float64Array(NT);
  for (const X of U) { if (X.name === 'BTC') continue; const c = X.c, t = X.ind.t; const r1 = new Float64Array(NT).fill(NaN); for (let i = 1; i < X.n; i++) { const k = t[i] - T0; if (k >= 0 && k < NT) r1[k] = Math.log(c[i] / c[i - 1]); }
    let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0, m = 0; const q = [];
    for (let k = 0; k < NT; k++) { const x = r1[k], y = B1[k]; const ok = isFinite(x) && isFinite(y); q.push(ok ? [x, y] : null); if (ok) { sa += x; sb += y; saa += x * x; sbb += y * y; sab += x * y; m++; }
      if (q.length > 30) { const o = q.shift(); if (o) { sa -= o[0]; sb -= o[1]; saa -= o[0] ** 2; sbb -= o[1] ** 2; sab -= o[0] * o[1]; m--; } }
      if (m >= 25) { const cv = sab / m - (sa / m) * (sb / m), va = saa / m - (sa / m) ** 2, vb = sbb / m - (sb / m) ** 2; if (va > 0 && vb > 0) { cs[k] += cv / Math.sqrt(va * vb); cn[k]++; } } } }
  M.c8_corr = Float64Array.from(cs, (x, i) => (cn[i] >= 10 ? x / cn[i] : NaN)); }
const at = (a, t) => { const i = t - T0; return i >= 0 && i < NT ? a[i] : NaN; };
for (const k in M) L.addInd(k, (X) => Float64Array.from(X.ind.t, (t) => at(M[k], t)));
const mAt = (k, d) => at(M[k], T(d));
// c8_nbuy — сколько из 9 правил покупки combo7 (мини 0–8: страх < 10, отложенная после выноса, волна ликвидаций, 6 вариантов паники в стейблах) выполнены в этот день
// (все условия рыночные: fng, dly20_100f, oidd30, usdt, othd, usdtd; NaN → условие ложно). Кандидат «У» (круг 8): покупки ×1,5 при c8_nbuy ≥ 3, не мемы.
const BUYR = C.mini.rules.filter((r) => r.f === 'buy').map((r) => r.conds);
const nbuyOf = (X) => Float64Array.from(X.ind.t, (_, j) => BUYR.reduce((s, cs) => s + (cs.every((cd) => { const v = X.ind[cd.ind][j]; return cd.op === '<' ? v < cd.v : v > cd.v; }) ? 1 : 0), 0));
L.addInd('c8_nbuy', nbuyOf);

// ---------- отчёт ----------
const run = (nm, p, o = {}) => C.run(nm, C.mini, p, o);
// без эпизода: добавка выключена в окне (c7_out = 0 внутри окна)
const EPS = { ...C.EPS, '2026': ['2026-01-01', '2026-12-31'] };
// для круга сделки (ctx → семья): помощники
const sell = C.sellAct, buy = C.buyAct;
module.exports = { BUYR, nbuyOf, C, O, L, P, T, LOG, tee, KDE, K4C, BASEX, pol, POL0, eqCheck, M, mAt, at, T0, NT, run, EPS, sell, buy, BTC };

// ---------- монета вне выгруженных страниц (LIT): рыночные индикаторы — с BTC по дате, свои — пересчёт (как agent4c_sim.coinFeatures / lab.js / agent_sim.derive) ----------
const PX = require('./panicx_sim.js');
function makeCoin(name, file, seg = 'alt', from = null) {
  const d = JSON.parse(fs.readFileSync(__dirname + '/cache/' + file, 'utf8'));
  const B = C.BY.BTC, bi = new Map(Array.from(B.ind.t, (t, i) => [t, i]));
  const rows = []; d.t.forEach((s, k) => { const t = Math.round(s / 86400); if (bi.has(t) && (!from || t >= T(from)) && d.c[k] > 0) rows.push([t, d.c[k], d.h[k], d.l[k], bi.get(t)]); });
  const n = rows.length, X = { name, n, N: n, seg, ind: {} }, I = X.ind;
  for (const k in B.ind) { const a = B.ind[k]; if (!a || typeof a.length !== 'number') continue; I[k] = Float64Array.from(rows, (r) => a[r[4]]); }
  I.t = Float64Array.from(rows, (r) => r[0]); I.c = Float64Array.from(rows, (r) => r[1]); I.h = Float64Array.from(rows, (r) => r[2]); I.l = Float64Array.from(rows, (r) => r[3]);
  I.btcp = Float64Array.from(rows, (r) => B.c[r[4]]); X.t = I.t; X.c = I.c; X.h = I.h; X.l = I.l;
  const c = X.c, rmx = (w) => Float64Array.from(c, (_, i) => { let m = -Infinity; for (let k = Math.max(0, i - w + 1); k <= i; k++) m = Math.max(m, c[k]); return m; }), rmn = (w) => Float64Array.from(c, (_, i) => { let m = Infinity; for (let k = Math.max(0, i - w + 1); k <= i; k++) m = Math.min(m, c[k]); return m; });
  { const mn = rmn(90); I.up90 = Float64Array.from(c, (x, i) => (x / mn[i] - 1) * 100); const mx = rmx(365); I.dd365 = Float64Array.from(c, (x, i) => (1 - x / mx[i]) * 100); }
  I.hi90 = Float64Array.from(c, (x, i) => { for (let j = Math.max(0, i - 6); j <= i; j++) { let top = j >= 60; for (let q = Math.max(0, j - 89); q < j && top; q++) if (c[q] > c[j]) top = false; if (top) return 1; } return 0; });
  I.lo90 = Float64Array.from(c, (x, i) => { for (let j = Math.max(0, i - 6); j <= i; j++) { let bot = j >= 60; for (let q = Math.max(0, j - 89); q < j && bot; q++) if (c[q] < c[j]) bot = false; if (bot) return 1; } return 0; });
  const b = I.btcp;
  for (const w of [90, 180]) { const beta = new Float64Array(n), vol = new Float64Array(n), corr = new Float64Array(n); let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, k = 0; const q = [];
    for (let i = 0; i < n; i++) { let x = NaN, y = NaN; if (i > 0 && b[i] > 0 && b[i - 1] > 0 && c[i] > 0 && c[i - 1] > 0) { x = Math.log(b[i] / b[i - 1]); y = Math.log(c[i] / c[i - 1]); }
      q.push([x, y]); if (!isNaN(x)) { sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; k++; }
      if (q.length > w) { const [x0, y0] = q.shift(); if (!isNaN(x0)) { sx -= x0; sy -= y0; sxx -= x0 * x0; syy -= y0 * y0; sxy -= x0 * y0; k--; } }
      if (k >= w * 0.8) { const vx = sxx / k - (sx / k) ** 2, vy = syy / k - (sy / k) ** 2, cv = sxy / k - (sx / k) * (sy / k); beta[i] = cv / vx; vol[i] = Math.sqrt(Math.max(vy, 0) * 365) * 100; corr[i] = cv / Math.sqrt(vx * vy); } else { beta[i] = NaN; vol[i] = NaN; corr[i] = NaN; } }
    I['beta' + w] = beta; I['vol' + w] = vol; I['corr' + w] = corr; }
  for (const w of [7, 14, 30, 60, 90, 180]) I['rel' + w] = Float64Array.from(c, (x, i) => (i >= w && b[i] > 0 && b[i - w] > 0 ? ((c[i] / c[i - w]) / (b[i] / b[i - w]) - 1) * 100 : NaN));
  for (const w of [7, 14, 30]) I['r' + w] = Float64Array.from(c, (x, i) => (i >= w ? (c[i] / c[i - w] - 1) * 100 : NaN));
  I.age = Float64Array.from(c, (_, i) => i); I.agei = I.age;
  I.hvv = Float64Array.from(I.vol180, (v, i) => (isFinite(v) ? v : I.vol90[i]));
  I.isbig = new Float64Array(n).fill(seg === 'big' ? 1 : 0); I.meme = new Float64Array(n).fill(seg === 'meme' ? 1 : 0); I.isalt = new Float64Array(n).fill(seg === 'alt' ? 1 : 0);
  PX.episodes(X);
  I.c8_nbuy = nbuyOf(X);
  return X;
}
Object.assign(module.exports, { makeCoin });
