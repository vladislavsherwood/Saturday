/* c15: ETF-версия combo8 для обычного брокера (research/c15_journal.md).
   Монеты BTC / ETH / SOL (цена монеты = замена ETF), только дни торгов США (по датам SPY), исполнение по закрытию торгового дня,
   цель дня — состояние «тени» combo8 (c11_port.mk, движок c11) на конец того же дня (решение тени — по вчерашним данным).
   Тень: полная combo8 (F75p), взнос M в месяц, по монетам поровну (среди монет, у которых уже есть ряд), разложен по дням месяца (как DCA combo8).
   ETF: взнос M в первый день месяца в кэш; кэш может приносить доход; комиссия фонда — распад единиц; комиссия брокера — fee(amt, nInMonth).
   Лимит — покупок (и продаж) в календарный месяц на все три ETF.
   Логи — scratchpad/c15/. */
const fs = require('fs');
const B = require('./c11_lib.js');
const CA = require('./c11_cands.js');
const PT = B.PT;
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c15/';
fs.mkdirSync(LOG, { recursive: true });
function tee(name) { const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
const NM = ['BTC', 'ETH', 'SOL'];
const XS = NM.map((n) => B.C.BY[n]);
const day = (t) => new Date(t * 864e5).toISOString().slice(0, 10);
const T = (s) => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5);
const TEND = Math.min(...XS.map((X) => X.t[X.n - 1]));
const TD = new Set(JSON.parse(fs.readFileSync(__dirname + '/cache/ohlcv_SPY.json')).t.map((s) => Math.floor(s / 86400)));
// цена и индекс по календарному дню
const IDX = XS.map((X) => { const m = new Map(); for (let i = 0; i < X.n; i++) m.set(X.t[i], i); return m; });
const px = (k, t) => { const i = IDX[k].get(t); return i == null ? NaN : XS[k].c[i]; };
const ym = (t) => { const d = new Date(t * 864e5); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
const ndays = (t) => { const d = new Date(t * 864e5); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); };
const isFirst = (t) => new Date(t * 864e5).getUTCDate() === 1;
const avail = (t) => XS.map((X, k) => IDX[k].has(t));
// старты: 1-е число каждого месяца 2018-01 … 2025-12
const STARTS = []; for (let y = 2018; y <= 2025; y++) for (let m = 0; m < 12; m++) STARTS.push(Math.round(Date.UTC(y, m, 1) / 864e5));
const H1END = T('2022-12-31'); // подбор: старты 2018-01…2021-12, итог на 2022-12-31; проверка: старты 2022-01…2025-12 до конца ряда

const POL = { full: CA.ALL.F75p, base: B.POLU };
const nosell = (pol) => ({ ...pol, c7_act: (ctx) => { const a = pol.c7_act(ctx); return a < 0 ? 0 : a; } });
const nowick = (pol) => ({ ...pol, wick: undefined, wickX: undefined });
const SC = new Map();
/* тень combo8 со старта t0 до t1: по дням — стоимость монет V[k][d], кэш C[k][d], всего W[d]; вложено по дням; налог (25%, средняя цена, перенос убытков) по желанию */
function shadow(pol, t0, { t1 = TEND, M = 1000, y = 0, tax = 0, lag = 0, key = null, w = [1, 1, 1], stk = [0, 0, 0] } = {}) {
  const ck = key && `${key}|${t0}|${t1}|${M}|${y}|${tax}|${lag}|${w}|${stk}`;
  const gs = stk.map((r) => Math.pow(1 + r, 1 / 365));
  if (ck && SC.has(ck)) return SC.get(ck);
  const n = t1 - t0 + 1, g = Math.pow(1 + y, 1 / 365);
  const V = XS.map(() => new Float64Array(n)), Cc = XS.map(() => new Float64Array(n)), W = new Float64Array(n), DEP = new Float64Array(n);
  const st = XS.map(() => null), bas = [0, 0, 0], carry = [0, 0, 0]; let taxPaid = 0, nSell = 0, nBuyDays = 0;
  for (let t = t0, d = 0; t <= t1; t++, d++) {
    const av = avail(t), wa = av.reduce((a, x, k) => a + (x ? w[k] : 0), 0);
    for (let k = 0; k < 3; k++) {
      if (!av[k]) { if (st[k]) { V[k][d] = st[k].units * XS[k].c[st[k].i - 1]; Cc[k][d] = st[k].cash; } continue; }
      if (!st[k]) st[k] = PT.mk(XS[k], B.C.mini, lag, IDX[k].get(t), pol);
      const s = st[k], u = (M * w[k] / wa) / ndays(t), p = px(k, t);
      if (y) s.cash *= g;
      if (stk[k]) s.units *= gs[k]; // стейкинг: монеты растут, резерв — нет
      const c0 = s.cash, u0 = s.units;
      s.step(u); DEP[d] += u;
      if (tax || true) {
        const soldU = s.sold > 0 ? s.sold / (p * (1 - 0.001)) : 0, boughtU = s.units - u0 + soldU, spent = c0 + u + s.sold - s.cash;
        if (boughtU > 1e-12) { bas[k] += spent; }
        if (soldU > 1e-12) {
          nSell++;
          const uu = u0 + Math.max(0, boughtU), cb = uu > 0 ? bas[k] * soldU / uu : 0; bas[k] -= cb;
          const gain = s.sold - cb;
          if (tax) { if (gain > 0) { const off = Math.min(carry[k], gain); carry[k] -= off; const tx = tax * (gain - off); s.cash -= tx; taxPaid += tx; } else carry[k] += -gain; }
        }
        if (s.spent > 1e-9) nBuyDays++;
      }
      V[k][d] = s.units * p; Cc[k][d] = s.cash;
    }
    W[d] = V[0][d] + V[1][d] + V[2][d] + Cc[0][d] + Cc[1][d] + Cc[2][d];
  }
  let liqTax = 0; for (let k = 0; k < 3; k++) if (st[k]) liqTax += Math.max(0, V[k][n - 1] - bas[k] - carry[k]) * 0.25;
  const r = { t0, t1, V, C: Cc, W, DEP, taxPaid, nSell, nBuyDays, liqTax };
  if (ck) SC.set(ck, r);
  return r;
}
/* ETF-счёт. cfg: { B: лимит сделок/мес, mode: 'track'|'dca'|'lump'|'btc', sh: тень, th: (ctx)→порог $, ... }
   комиссия фонда ter (0,25%/год), доход на кэш y, комиссия брокера fee(amt, nThisMonth) */
const ONEPLUS = (amt, n) => (n <= 10 ? 0 : Math.max(24, 0.003 * amt));
const ZERO = (amt) => Math.max(2, 0.001 * amt);
const NOFEE = () => 0;
function etf(cfg, t0, { t1 = TEND, M = 1000, y = 0, ter = 0.0025, terK = null, stk = [0, 0, 0], fee = NOFEE, tdOnly = true, log = null } = {}) {
  const n = t1 - t0 + 1, g = Math.pow(1 + y, 1 / 365), dkK = [0, 1, 2].map((k) => Math.pow(1 - (terK ? terK[k] : ter), 1 / 365) * Math.pow(1 + stk[k], 1 / 365));
  const u = [0, 0, 0]; let cash = 0, mo = -1, nm = 0, fees = 0, nTr = 0, taxPaid = 0, carry = 0, nSell = 0, nTlh = 0, liqTax = 0; const bas = [0, 0, 0];
  const W = new Float64Array(n), DEP = new Float64Array(n), ctx = { cfg, u, M };
  const trd = []; // торговые дни месяца (для расписаний)
  for (let t = t0, d = 0; t <= t1; t++, d++) {
    if (ym(t) !== mo) { mo = ym(t); nm = 0; cash += M; DEP[d] += M; ctx.mStart = t; }
    if (y) cash *= g;
    for (let k = 0; k < 3; k++) u[k] *= dkK[k];
    const P = [0, 1, 2].map((k) => px(k, t)), av = P.map((p) => p > 0);
    const val = () => u.reduce((s, x, k) => s + (x > 0 ? x * P[k] : 0), 0);
    const isTD = tdOnly ? TD.has(t) : true;
    if (isTD) {
      ctx.t = t; ctx.d = d; ctx.P = P; ctx.av = av; ctx.cash = cash; ctx.Wv = cash + val(); ctx.nm = nm; ctx.left = cfg.B - nm;
      const orders = cfg.decide(ctx); // [[k, $ (>0 купить, <0 продать)], …]
      for (const [k, amt0] of orders) {
        if (nm >= cfg.B) break;
        if (amt0 > 0) {
          const amt = Math.min(cash, amt0); if (!(amt > 1)) continue;
          const f = fee(amt, nm + 1); u[k] += (amt - f) / P[k]; cash -= amt; fees += f; nm++; nTr++; bas[k] += amt;
          if (log) log.push([day(t), NM[k], amt]);
        } else if (amt0 < 0) {
          const amt = Math.min(-amt0, u[k] * P[k]); if (!(amt > 1)) continue;
          const du = amt / P[k], cb = bas[k] * du / u[k]; bas[k] -= cb; u[k] -= du; const f = fee(amt, nm + 1);
          let gain = amt - f - cb, tx = 0; const tr = cfg.tax != null ? cfg.tax : 0.25;
          if (gain > 0) { const off = Math.min(carry, gain); carry -= off; tx = tr * (gain - off); } else carry += -gain; // убытки переносятся
          cash += amt - f - tx; fees += f; taxPaid += tx; nm++; nTr++; nSell++;
          if (log) log.push([day(t), NM[k], -amt]);
        }
      }
    }
    // сбор налогового убытка (cfg.tlh): позиция в минусе больше tlh — продать и сразу купить ETF другого эмитента (2 сделки), убыток — в перенос
    if (isTD && cfg.tlh) for (let k = 0; k < 3; k++) {
      const v = u[k] * P[k]; if (!(v > 0) || nm + 2 > cfg.B - (cfg.tlhKeep || 0)) continue;
      const un = v - bas[k]; if (un < -cfg.tlh * v) { carry += -un; bas[k] = v; nm += 2; nTr += 2; nTlh++; }
    }
    W[d] = cash + val();
    if (d === n - 1) { // налог при продаже всего на конце (для строки «после ликвидации»)
      let g = 0; for (let k = 0; k < 3; k++) if (u[k] > 0) g += u[k] * P[k] - bas[k];
      liqTax = Math.max(0, g - carry) * (cfg.tax != null ? cfg.tax : 0.25);
    }
  }
  return { t0, t1, W, DEP, fees, nTr, nSell, nTlh, taxPaid, cash, u, liqTax };
}
// ровный DCA: расписание — дни-номера среди торговых дней месяца (0, 7, 14 …), на каждый — кэш / (оставшиеся даты) поровну на доступные ETF
function dcaCfg(Bm, dates) {
  return { B: Bm, decide: (c) => {
    const tdm = []; for (let t = c.mStart; ym(t) === ym(c.mStart); t++) if (TD.has(t)) tdm.push(t);
    const pos = tdm.indexOf(c.t), di = dates.indexOf(pos); if (di < 0) return [];
    const ks = [0, 1, 2].filter((k) => c.av[k]), rem = dates.filter((x) => x < tdm.length).length - di, ww = dcaCfg.w || [1, 1, 1], ws = ks.reduce((a, k) => a + ww[k], 0);
    const amt = c.cash / Math.max(1, rem); return ks.map((k) => [k, amt * ww[k] / ws]);
  } };
}
const btcCfg = (Bm, dates) => ({ B: Bm, decide: (c) => { const r = dcaCfg(Bm, dates).decide(c); const s = r.reduce((a, [, x]) => a + x, 0); return s > 0 ? [[0, s]] : []; } });
/* слежение за тенью: цель монеты k = доля монеты в тени × стоимость ETF-счёта; разрыв gap = цель − есть.
   o: { th: порог разрыва (в долях M), thw: порог в долях счёта, keep: сколько сделок держать про запас для «сильных», strong: порог сильного (доля счёта),
        sell: порог продажи (доля счёта, отрицательный разрыв) или null, eom: докупить всё в последние дни месяца при остатке лимита, dayLag: тень на день раньше } */
function trackCfg(Bm, sh, o = {}) {
  const th = o.th != null ? o.th : 0.5, thw = o.thw || 0, keep = o.keep || 0, strong = o.strong != null ? o.strong : 0.05;
  return { B: Bm, tax: o.tax, decide: (c) => {
    const d = c.d - (o.dayLag || 0); if (d < 0) return [];
    const Ws = sh.W[d]; if (!(Ws > 0)) return [];
    const gaps = [0, 1, 2].map((k) => (c.av[k] ? (sh.V[k][d] / Ws) * c.Wv - c.u[k] * c.P[k] : 0));
    if (o.pre) { // заранее: доля pre от взноса монеты на остаток месяца, если тень по монете вложена > 50% (режим «вкладывать взнос»)
      const dl = ndays(c.t) - new Date(c.t * 864e5).getUTCDate() + 1, ww = o.w || [1, 1, 1], wa = [0, 1, 2].reduce((a, k) => a + (c.av[k] ? ww[k] : 0), 0);
      for (let k = 0; k < 3; k++) if (c.av[k]) { const ck = sh.C[k][d], vk = sh.V[k][d]; if (vk / (vk + ck) > 0.5) gaps[k] += o.pre * c.M * ww[k] / wa * dl / ndays(c.t); } }
    const thr = th * c.M + thw * c.Wv;
    let tdLeft = 0; if (o.eom) { for (let t = c.t + 1; ym(t) === ym(c.t); t++) if (TD.has(t)) tdLeft++; }
    const out = [];
    const ord = [0, 1, 2].sort((a, b) => Math.abs(gaps[b]) - Math.abs(gaps[a]));
    let left = c.left;
    if (o.maxDay) left = Math.min(left, o.maxDay);
    if (o.pace) { // темп: к k-му торговому дню месяца потрачено не больше B × (k + pace) / дней
      let k = 0, nT = 0; for (let t = c.mStart; ym(t) === ym(c.mStart); t++) if (TD.has(t)) { nT++; if (t <= c.t) k++; }
      left = Math.min(left, Math.floor(c.cfg.B * Math.min(1, (k + o.pace) / nT)) - c.nm);
    }
    for (const k of ord) {
      const gp = gaps[k]; if (left <= 0) break;
      if (gp > 0) {
        const isStrong = gp > strong * c.Wv, eomNow = o.eom && tdLeft < o.eom && gp > (o.eomMin || 0.05) * c.M;
        if (!(gp > thr || eomNow)) continue;
        if (!isStrong && !eomNow && left <= keep) continue;
        out.push([k, gp]); left--;
      } else if (o.sell != null && -gp > o.sell * c.Wv && -gp > (o.sellRel || 0) * c.u[k] * c.P[k] && left > (o.sellKeep || 0)) { out.push([k, gp * (o.sellFr || 1)]); left--; }
    }
    // кэша не хватает — делим пропорционально
    const need = out.filter(([, a]) => a > 0).reduce((s, [, a]) => s + a, 0);
    if (need > c.cash && need > 0) for (const e of out) if (e[1] > 0) e[1] *= c.cash / need;
    return out;
  } };
}
// ---- метрики ----
function irr(flows) { // flows: [[дни от начала, $ (взнос < 0, итог > 0)], …] — годовая IRR
  const f = (r) => flows.reduce((s, [d, x]) => s + x * Math.pow(1 + r, -d / 365.25), 0);
  let lo = -0.99, hi = 10; if (f(lo) * f(hi) > 0) return NaN;
  for (let it = 0; it < 100; it++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
function res(r, tEnd) { // итог на день tEnd: стоимость, вложено, IRR, просадка (по индексу без взносов)
  const dEnd = tEnd - r.t0; if (dEnd < 0 || dEnd >= r.W.length) return null;
  const fl = []; let inv = 0; for (let d = 0; d <= dEnd; d++) if (r.DEP[d]) { fl.push([d, -r.DEP[d]]); inv += r.DEP[d]; }
  fl.push([dEnd, r.W[dEnd]]);
  let nav = 1, pk = 1, mdd = 0;
  for (let d = 1; d <= dEnd; d++) { const prev = r.W[d - 1]; if (prev > 0) { nav *= (r.W[d] - r.DEP[d]) / prev; pk = Math.max(pk, nav); mdd = Math.min(mdd, nav / pk - 1); } }
  const out = { val: r.W[dEnd], inv, irr: irr(fl), mdd };
  if (dEnd === r.W.length - 1 && r.liqTax != null) { const v2 = r.W[dEnd] - r.liqTax, fl2 = fl.slice(0, -1).concat([[dEnd, v2]]); out.valL = v2; out.irrL = irr(fl2); }
  return out;
}
const q = (a, p) => { const s = [...a].filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * p, lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); };
const pct = (x, n = 1) => (x * 100).toFixed(n);
module.exports = { B, CA, PT, LOG, tee, NM, XS, day, T, TEND, TD, IDX, px, ym, ndays, avail, STARTS, H1END, POL, nosell, nowick, shadow, etf, dcaCfg, btcCfg, trackCfg, irr, res, q, pct, ONEPLUS, ZERO, NOFEE };
/* оценка: run(t0) → счёт; по стартам — итог на конец ряда, на H1END (только старты подбора), через 3 и 5 лет */
const ADDY = (t, yrs) => { const d = new Date(t * 864e5); return Math.round(Date.UTC(d.getUTCFullYear() + yrs, d.getUTCMonth(), d.getUTCDate()) / 864e5); };
function evalRun(run) {
  const out = [];
  for (const t0 of STARTS) {
    const r = run(t0), e = { t0, end: res(r, TEND), nTr: r.nTr, nSell: r.nSell, nTlh: r.nTlh, tax: r.taxPaid, mon: (TEND - t0) / 30.44 };
    if (t0 <= T('2021-12-01')) e.h1 = res(r, H1END);
    for (const yy of [3, 5]) { const te = ADDY(t0, yy); if (te <= TEND) e['y' + yy] = res(r, te); }
    out.push(e);
  }
  return out;
}
// сводка к эталону (обычно полная combo8): по полю f ('end' | 'h1' | 'y3' | 'y5') и набору стартов sel ('all' | 'tune' | 'test')
function summ(E, R, f = 'end', sel = 'all') {
  const ok = (e) => e[f] && (sel === 'all' || (sel === 'tune' ? e.t0 <= T('2021-12-01') : e.t0 >= T('2022-01-01')));
  const idx = E.map((e, i) => i).filter((i) => ok(E[i]) && R[i][f]);
  const ir = idx.map((i) => E[i][f].irr), dI = idx.map((i) => E[i][f].irr - R[i][f].irr), dL = idx.map((i) => Math.log(E[i][f].val / R[i][f].val));
  const mult = idx.map((i) => E[i][f].val / E[i][f].inv), mdd = idx.map((i) => E[i][f].mdd);
  return { n: idx.length, irrMed: q(ir, 0.5), irrP10: q(ir, 0.1), dImed: q(dI, 0.5), dIp10: q(dI, 0.1), dImin: Math.min(...dI), dLmed: q(dL, 0.5), dLp10: q(dL, 0.1), dLmin: Math.min(...dL),
    better: dL.filter((x) => x > 0).length / Math.max(1, dL.length), multMed: q(mult, 0.5), multP10: q(mult, 0.1), mddMed: q(mdd, 0.5), mddMin: Math.min(...mdd) };
}
const sgn = (x, n = 2) => (x >= 0 ? '+' : '') + (x * 100).toFixed(n);
function line(nm, E, R, o = {}) {
  const a = summ(E, R, 'end', 'all'), h = summ(E, R, 'h1', 'tune'), ts = summ(E, R, 'end', 'test'), y5 = summ(E, R, 'y5', 'all');
  const s = `${nm.padEnd(o.w || 30)} IRR мед ${pct(a.irrMed)}% p10 ${pct(a.irrP10)}% | к эт.: ΔIRR мед ${sgn(a.dImed)} p10 ${sgn(a.dIp10)} мин ${sgn(a.dImin)} п.п.; Δлог мед ${sgn(a.dLmed, 1)}% p10 ${sgn(a.dLp10, 1)}% лучше ${pct(a.better, 0)}% | итог×вл мед ${a.multMed.toFixed(2)} p10 ${a.multP10.toFixed(2)} | просадка мед ${pct(a.mddMed, 0)}% худш ${pct(a.mddMin, 0)}% || подбор ΔIRR мед ${sgn(h.dImed)} p10 ${sgn(h.dIp10)} | проверка ΔIRR мед ${sgn(ts.dImed)} p10 ${sgn(ts.dIp10)} лучше ${pct(ts.better, 0)}% | 5 лет ΔIRR мед ${sgn(y5.dImed)}`;
  const st = E.filter((e) => e.nTr != null); let s2 = s;
  if (o.liq && E[0].end.irrL != null) { const iL = E.map((e) => e.end.irrL), dIL = E.map((e, i) => e.end.irrL - R[i].end.irr), dLL = E.map((e, i) => Math.log(e.end.valL / R[i].end.val));
    s2 += ` | ПОСЛЕ ЛИКВИДАЦИИ IRR мед ${pct(q(iL, 0.5))}% p10 ${pct(q(iL, 0.1))}% ΔIRR мед ${sgn(q(dIL, 0.5))} p10 ${sgn(q(dIL, 0.1))} Δлог мед ${sgn(q(dLL, 0.5), 1)}%`; }
  if (st.length) { const tr = q(st.map((e) => e.nTr / e.mon), 0.5), sl = q(st.map((e) => (e.nSell || 0) / e.mon * 12), 0.5), tx = q(st.map((e) => e.tax / e.end.inv), 0.5); s2 += ` | сделок/мес ${tr.toFixed(1)} продаж/год ${sl.toFixed(1)} налог/вложено ${pct(tx, 0)}%`; }
  if (!o.quiet) console.log(s2);
  return { a, h, ts, y5, s: s2 };
}
Object.assign(module.exports, { evalRun, summ, line, sgn, ADDY });
/* продажи combo8 по группам: страх (11, 12), вершины (15, 16), прочие (14, 18–22). sellMod(pol, { fear, top, other }) — множитель доли продажи группы (0 — выключить) */
const RIX = new Map(B.C.mini.rules.map((r, i) => [r, i]));
const GRP = (i) => (i === 11 || i === 12 ? 'fear' : i === 15 || i === 16 ? 'top' : 'other');
const sellMod = (pol, m) => ({ ...pol, c7_act: (ctx) => { const a = pol.c7_act(ctx); if (!(a < 0)) return a; const g = m[GRP(RIX.get(ctx.r))]; return g == null ? a : g === 0 ? 0 : Math.max(-1, a * g); } });
Object.assign(module.exports, { RIX, GRP, sellMod });
