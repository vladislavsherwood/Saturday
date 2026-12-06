/* c16: combo8 на фиксированной сумме без пополнений (research/c16_journal.md, бриф research/brief_c16.md).
   Основа — c15_lib (тень combo8, ETF-счёт, trackCfg) и движок c11 (c11_port.mk, F75p). Ничего в них не меняю.
   Капитал CAP в день старта, взносов нет. Монеты BTC/ETH/SOL (цена монеты = замена ETF).
   «Тень» (виртуальный счёт combo8) даёт целевую долю каждой монеты в капитале; ETF-счёт следит за ней с порогами c15 (trackCfg) и лимитом сделок.
   Тени:
     fixShadow — combo8 на самой фиксированной сумме: по рукаву на монету (доля капитала), стартовая доля f в рынок, r — в резерв, остальное — «очередь взносов»,
                 из очереди каждый день виртуальный взнос (lin: Q0/N в день; exp: Q/N), выручка продаж — в резерв (rec 'res') или в очередь (rec 'queue').
     dcaShadow — combo8 с ежедневными взносами (как у владельца), со старта t0 или «зрелая» (с начала ряда монеты); отдаёт долю «в рынке» по монете (рукава) или доли счёта целиком.
   Логи — scratchpad/c16/. */
const fs = require('fs');
const L = require('./c15_lib.js');
const { B, PT, XS, NM, IDX, px, ym, ndays, TD, TEND, T, STARTS, H1END, POL, day, q, pct, ADDY } = L;
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c16/';
fs.mkdirSync(LOG, { recursive: true });
function tee(name) { const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
const FEE = 0.001;
const STK = [0, 0.025, 0.06];
const T0K = XS.map((X) => X.t[0]); // первый день ряда монеты
const availK = (k, t) => IDX[k].has(t);

/* тень на фиксированной сумме: рукав монеты k = CAP × w_k / Σ w (монеты, доступные в день старта; монета без ряда на старте — рукав ждёт в кэше и входит в день появления ряда).
   o: { f: доля рукава в рынок в первый день, r: доля рукава сразу в резерв, N: дней виртуального взноса, drip: 'lin'|'exp', rec: 'res'|'queue', recN: дней для выручки в очереди,
        stk: стейкинг монет, y: доход на кэш, w: веса, late: 'wait' (рукав новой монеты ждёт) | 'none' (новые монеты не берём) , pol } */
const FSC = new Map();
function fixShadow(t0, o = {}) {
  const { f = 0, r = 0, N = 365, drip = 'lin', rec = 'res', stk = [0, 0, 0], y = 0, w = [1, 1, 1], late = 'wait', pol = POL.full, t1 = TEND, lag = 0, key = null } = o;
  const ck = key && `${key}|${t0}|${f}|${r}|${N}|${drip}|${rec}|${stk}|${y}|${w}|${late}|${t1}|${lag}|${o.recN}|${o.unitMin}|${o.vu ? o.vu.mode + o.vu.N : ''}`;
  if (ck && FSC.has(ck)) return FSC.get(ck);
  const n = t1 - t0 + 1, g = Math.pow(1 + y, 1 / 365), gs = stk.map((x) => Math.pow(1 + x, 1 / 365));
  const ks = [0, 1, 2].filter((k) => late === 'wait' || availK(k, t0)), ws = ks.reduce((a, k) => a + w[k], 0);
  const sleeve = [0, 1, 2].map((k) => (ks.includes(k) ? w[k] / ws : 0)); // доли капитала (CAP = 1)
  const V = XS.map(() => new Float64Array(n)), Cc = XS.map(() => new Float64Array(n)), W = new Float64Array(n);
  const st = [null, null, null], Q = [0, 0, 0], wait = sleeve.slice(), Q0 = [0, 0, 0], unitR = [0, 0, 0]; let nSellD = 0, nBuyD = 0;
  for (let t = t0, d = 0; t <= t1; t++, d++) {
    for (let k = 0; k < 3; k++) {
      if (!sleeve[k]) continue;
      if (!availK(k, t)) { if (st[k]) { V[k][d] = st[k].units * XS[k].c[st[k].i - 1]; Cc[k][d] = st[k].cash + Q[k]; } else { wait[k] *= g; Cc[k][d] = wait[k]; } continue; }
      const p = px(k, t);
      if (!st[k]) { // вход рукава: f — в монету по закрытию дня, r — в резерв, остальное — в очередь
        st[k] = PT.mk(XS[k], B.C.mini, lag, IDX[k].get(t), pol); const S = wait[k]; wait[k] = 0;
        st[k].units = (S * f * (1 - FEE)) / p; st[k].cash = S * r; Q[k] = S * (1 - f - r); Q0[k] = Q[k];
        unitR[k] = Q0[k] / N; // в тот же день движок делает и своё действие дня (решение — по вчерашним данным)
      }
      const s = st[k];
      if (y) { s.cash *= g; Q[k] *= g; }
      if (stk[k]) s.units *= gs[k];
      let u = 0;
      if (Q[k] > 1e-12) { u = drip === 'exp' ? Q[k] / N : Math.min(Q[k], Math.max(unitR[k], o.unitMin ? o.unitMin * sleeve[k] : 0)); Q[k] -= u; }
      if (o.vu && s.cash > 0) { // виртуальный взнос из резерва: lin — рукав/N в день, пока есть резерв; exp — резерв/N
        const v = o.vu.mode === 'exp' ? s.cash / o.vu.N : Math.min(s.cash, sleeve[k] / o.vu.N); s.cash -= v; u += v; }
      s.step(u);
      if (s.sold > 0) { nSellD++; if (rec === 'queue') { const m = Math.min(s.sold, s.cash); s.cash -= m; Q[k] += m; if (o.recN) unitR[k] = Q[k] / o.recN; } }
      if (s.spent > 1e-12) nBuyD++;
      V[k][d] = s.units * p; Cc[k][d] = s.cash + Q[k];
    }
    W[d] = V[0][d] + V[1][d] + V[2][d] + Cc[0][d] + Cc[1][d] + Cc[2][d];
  }
  const res = { t0, t1, V, C: Cc, W, DEP: (() => { const a = new Float64Array(n); a[0] = 1; return a; })(), sleeve, nSellD, nBuyD };
  if (ck) FSC.set(ck, res);
  return res;
}

/* тень combo8 со взносами по рукавам: на монету — постоянный дневной взнос (1/день), со дня from_k = max(t0 − warm, начало ряда) (warm = Infinity — «зрелая», с начала ряда).
   Возвращает для каждого календарного дня t: inv_k(t) = доля «в рынке» рукава монеты k (V/(V+C)) и value-доли счёта. */
const DSC = new Map();
function dcaShadowFull(fromT, o = {}) { // по монетам: от дня fromT (или начала ряда) до TEND; массивы по календарным дням от fromT
  const { stk = [0, 0, 0], y = 0, pol = POL.full, lag = 0 } = o;
  const ck = `${fromT}|${stk}|${y}|${lag}|${o.tag || ''}`; if (DSC.has(ck)) return DSC.get(ck);
  const n = TEND - fromT + 1, g = Math.pow(1 + y, 1 / 365), gs = stk.map((x) => Math.pow(1 + x, 1 / 365));
  const V = XS.map(() => new Float64Array(n)), Cc = XS.map(() => new Float64Array(n)); const st = [null, null, null];
  for (let t = fromT, d = 0; t <= TEND; t++, d++) for (let k = 0; k < 3; k++) {
    if (!availK(k, t)) { if (st[k]) { V[k][d] = st[k].units * XS[k].c[st[k].i - 1]; Cc[k][d] = st[k].cash; } continue; }
    if (!st[k]) st[k] = PT.mk(XS[k], B.C.mini, lag, IDX[k].get(t), pol);
    const s = st[k]; if (y) s.cash *= g; if (stk[k]) s.units *= gs[k];
    s.step(1); V[k][d] = s.units * px(k, t); Cc[k][d] = s.cash;
  }
  const r = { fromT, V, C: Cc }; DSC.set(ck, r); return r;
}
/* «тень-цель» для фиксированной суммы из тени со взносами.
   mode 'sleeve': цель монеты k = доля рукава k (поровну среди монет, у которых есть ряд) × доля «в рынке» рукава k тени;
   mode 'port'  : цель = доля монеты в капитале тени (как c15; монеты с большим вложенным весят больше). */
function dcaTarget(t0, o = {}) {
  const { warm = 0, mode = 'sleeve', t1 = TEND, w = [1, 1, 1] } = o;
  const fromT = warm === Infinity ? T0K[0] : t0 - warm; const S = dcaShadowFull(fromT, o);
  const n = t1 - t0 + 1, V = XS.map(() => new Float64Array(n)), W = new Float64Array(n).fill(1), Cc = XS.map(() => new Float64Array(n));
  for (let t = t0, d = 0; t <= t1; t++, d++) {
    const dd = t - fromT, ks = [0, 1, 2].filter((k) => availK(k, t) && S.V[k][dd] + S.C[k][dd] > 0);
    if (mode === 'sleeve') { const ws = ks.reduce((a, k) => a + w[k], 0); for (const k of ks) { const tot = S.V[k][dd] + S.C[k][dd]; V[k][d] = (w[k] / ws) * S.V[k][dd] / tot; Cc[k][d] = (w[k] / ws) - V[k][d]; } }
    else { const tot = [0, 1, 2].reduce((a, k) => a + S.V[k][dd] + S.C[k][dd], 0); for (let k = 0; k < 3; k++) { V[k][d] = tot > 0 ? S.V[k][dd] / tot : 0; Cc[k][d] = tot > 0 ? S.C[k][dd] / tot : 0; } }
  }
  return { t0, t1, V, C: Cc, W };
}

/* фиксированный ETF-счёт: CAP в кэше в день старта, дальше решения cfg.decide (как L.etf, без взносов). */
function fx(cfg, t0, { t1 = TEND, CAP = 1, y = 0, ter = 0.0025, stk = [0, 0, 0], fee = L.NOFEE, tdOnly = true, log = null } = {}) {
  const n = t1 - t0 + 1, g = Math.pow(1 + y, 1 / 365), dk = [0, 1, 2].map((k) => Math.pow(1 - ter, 1 / 365) * Math.pow(1 + stk[k], 1 / 365));
  const u = [0, 0, 0]; let cash = CAP, mo = -1, nm = 0, fees = 0, nTr = 0, nSell = 0, maxM = 0;
  const W = new Float64Array(n), DEP = new Float64Array(n), INV = new Float32Array(n), ctx = { cfg, u, M: 0 }; DEP[0] = CAP;
  for (let t = t0, d = 0; t <= t1; t++, d++) {
    if (ym(t) !== mo) { mo = ym(t); nm = 0; ctx.mStart = t; }
    if (y) cash *= g;
    for (let k = 0; k < 3; k++) u[k] *= dk[k];
    const P = [0, 1, 2].map((k) => px(k, t)), av = P.map((p) => p > 0);
    const val = () => u.reduce((s, x, k) => s + (x > 0 ? x * P[k] : 0), 0);
    if (tdOnly ? TD.has(t) : true) {
      ctx.t = t; ctx.d = d; ctx.P = P; ctx.av = av; ctx.cash = cash; ctx.Wv = cash + val(); ctx.nm = nm; ctx.left = cfg.B - nm;
      for (const [k, amt0] of cfg.decide(ctx)) {
        if (nm >= cfg.B) break;
        if (amt0 > 0) { const amt = Math.min(cash, amt0); if (!(amt > 1e-6 * CAP)) continue; const f = fee(amt, nm + 1); u[k] += (amt - f) / P[k]; cash -= amt; fees += f; nm++; nTr++; if (log) log.push([day(t), NM[k], amt]); }
        else if (amt0 < 0) { const amt = Math.min(-amt0, u[k] * P[k]); if (!(amt > 1e-6 * CAP)) continue; u[k] -= amt / P[k]; const f = fee(amt, nm + 1); cash += amt - f; fees += f; nm++; nTr++; nSell++; if (log) log.push([day(t), NM[k], -amt]); }
      }
      maxM = Math.max(maxM, nm);
    }
    W[d] = cash + val(); INV[d] = 1 - cash / W[d];
  }
  return { t0, t1, W, DEP, INV, fees, nTr, nSell, maxM };
}
// крипто-счёт «как тень»: тень сама и есть счёт (сделки — дни движка); W берётся из тени
const asAcc = (sh) => ({ t0: sh.t0, t1: sh.t1, W: sh.W, DEP: sh.DEP, INV: (() => { const n = sh.W.length, a = new Float32Array(n); for (let d = 0; d < n; d++) a[d] = (sh.V[0][d] + sh.V[1][d] + sh.V[2][d]) / sh.W[d]; return a; })(), nTr: null });

/* базы (ETF-счёт, лимит не мешает): lump — всё в день старта поровну на доступные ETF и держать; dcaN — равными частями раз в месяц (1-й торговый день) N месяцев; btc — всё в BTC в день старта.
   Монеты без ряда на старте: в lump не входят (держим доступные); в dcaN — входят с появлением ряда. */
const lumpCfg = (only = null) => ({ B: 99, done: false, decide(c) { if (this.done) return []; this.done = true; const ks = only != null ? [only] : [0, 1, 2].filter((k) => c.av[k]); return ks.map((k) => [k, c.cash / ks.length]); } });
const dcaNCfg = (N) => { let left = N, mo = -1; return { B: 99, decide(c) { const m = ym(c.t); if (m === mo || left <= 0) return []; mo = m; const ks = [0, 1, 2].filter((k) => c.av[k]); const amt = c.cash / left; left--; return ks.map((k) => [k, amt / ks.length]); } }; };

/* метрики фиксированной суммы по стартам: итог/старт (mult), CAGR, просадка, доля в рынке; на конец ряда, на H1END (старты подбора), через 1/3/5 лет */
function resF(r, tEnd) {
  const dEnd = tEnd - r.t0; if (dEnd < 0 || dEnd >= r.W.length) return null;
  const W0 = r.W[0] > 0 ? r.W[0] : r.DEP[0]; let pk = 0, mdd = 0, inv = 0;
  for (let d = 0; d <= dEnd; d++) { pk = Math.max(pk, r.W[d]); mdd = Math.min(mdd, r.W[d] / pk - 1); if (r.INV) inv += r.INV[d]; }
  const mult = r.W[dEnd] / W0, yrs = dEnd / 365.25;
  return { mult, cagr: yrs > 0 ? Math.pow(mult, 1 / yrs) - 1 : NaN, mdd, inv: r.INV ? inv / (dEnd + 1) : NaN, yrs };
}
function evalF(run, sel = STARTS) {
  const out = [];
  for (const t0 of sel) {
    const r = run(t0), e = { t0, end: resF(r, TEND), nTr: r.nTr, nSell: r.nSell, maxM: r.maxM, mon: (TEND - t0) / 30.44 };
    if (t0 <= T('2021-12-01')) e.h1 = resF(r, H1END);
    for (const yy of [1, 3, 5]) { const te = ADDY(t0, yy); if (te <= TEND) e['y' + yy] = resF(r, te); }
    out.push(e);
  }
  return out;
}
const isTune = (e) => e.t0 <= T('2021-12-01'), isTest = (e) => e.t0 >= T('2022-01-01');
const lg = Math.log;
/* сводка: f — поле ('end'|'h1'|'y1'|'y3'|'y5'), sel — 'all'|'tune'|'test'; Rb — база для «лучше» */
function sumF(E, f = 'end', sel = 'all', Rb = null) {
  const ix = E.map((e, i) => i).filter((i) => E[i][f] && (sel === 'all' || (sel === 'tune' ? isTune(E[i]) : isTest(E[i]))));
  const m = ix.map((i) => E[i][f].mult), c = ix.map((i) => E[i][f].cagr), dd = ix.map((i) => E[i][f].mdd), iv = ix.map((i) => E[i][f].inv);
  const o = { n: ix.length, mMed: q(m, 0.5), mP10: q(m, 0.1), mMin: Math.min(...m), cMed: q(c, 0.5), cP10: q(c, 0.1), cMin: Math.min(...c), ddMed: q(dd, 0.5), ddMin: Math.min(...dd), inv: q(iv, 0.5),
    lMed: q(m.map(lg), 0.5), lP10: q(m.map(lg), 0.1) };
  if (Rb) { const b = ix.filter((i) => Rb[i][f]).map((i) => lg(E[i][f].mult / Rb[i][f].mult)); o.better = b.filter((x) => x > 1e-9).length / Math.max(1, b.length); o.dlMed = q(b, 0.5); o.dlP10 = q(b, 0.1); }
  return o;
}
const tpm = (E) => { const s = E.filter((e) => e.nTr != null); return s.length ? q(s.map((e) => e.nTr / e.mon), 0.5) : NaN; };
const f2 = (x, n = 2) => (Number.isFinite(x) ? x.toFixed(n) : '—');
/* строка отчёта: конец ряда (все старты), подбор (h1, старты 2018–2021), проверка (старты 2022–2025, конец ряда) */
function lineF(nm, E, Rb = null, o = {}) {
  const a = sumF(E, 'end', 'all', Rb), h = sumF(E, 'h1', 'tune', Rb), ts = sumF(E, 'end', 'test', Rb), y3 = sumF(E, 'y3', 'all', Rb);
  const sc = h.lMed + h.lP10; // оценка подбора: лог итога/старта на 31.12.2022 — медиана + p10
  const s = `${nm.padEnd(o.w || 44)} | ВСЕ итог/старт мед ${f2(a.mMed)} p10 ${f2(a.mP10)} худш ${f2(a.mMin)} CAGR мед ${pct(a.cMed, 1)}% p10 ${pct(a.cP10, 1)}% | просадка мед ${pct(a.ddMed, 0)}% худш ${pct(a.ddMin, 0)}% | в рынке ${pct(a.inv, 0)}%`
    + (Rb ? ` | лучше базы ${pct(a.better, 0)}%` : '') + ` | 3г CAGR мед ${pct(y3.cMed, 1)}% p10 ${pct(y3.cP10, 1)}%`
    + ` || ПОДБОР (на 31.12.22) мед ${f2(h.mMed)} p10 ${f2(h.mP10)} оценка ${f2(sc, 3)}` + (Rb ? ` Δлог к базе мед ${f2(h.dlMed, 3)}` : '')
    + ` | ПРОВЕРКА мед ${f2(ts.mMed)} p10 ${f2(ts.mP10)} худш ${f2(ts.mMin)}` + (Rb ? ` лучше ${pct(ts.better, 0)}%` : '') + ` | сделок/мес ${f2(tpm(E), 1)}`;
  if (!o.quiet) console.log(s);
  return { a, h, ts, y3, sc, s };
}
module.exports = { L, LOG, tee, STK, T0K, fixShadow, dcaShadowFull, dcaTarget, fx, asAcc, lumpCfg, dcaNCfg, resF, evalF, sumF, lineF, tpm, f2, isTune, isTest };
