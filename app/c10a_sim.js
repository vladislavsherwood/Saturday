/* c10a: опционы как способ ИСПОЛНЕНИЯ сигналов combo8 (research/c10a_journal.md).
   edge(X, S, lag, part, pol, opt) — копия panicx_sim.edge (только то, что использует combo8-список + polW: правила, Boost-паника pol.buy/release,
   ловушка для фитилей pol.wick с once/size:'place'/every/age, pol.c7_act) + слой опционов opt. Без opt (или opt = {}) итог совпадает с panicx_sim.edge
   (проверка c10a_r0.js). Все сделки — по закрытию дня i, решение правила — по дню j = i − 1 − lag (как в стенде).
   Опционы — европейские, расчётные (как USDC-опционы Deribit), цена — Блэк по форварду F = S·exp(b·T), IV = opt.iv(X, i, z) (z — стандартизованный страйк ln(K/F)/(σ_atm·√T)).
   Продажа — по «бидy»: премия × (1 − opt.spr(z)) − комиссия min(0,03% базового, 12,5% премии); выкуп — по «аску» (× (1 + spr)) + комиссия; экспирация в деньгах —
   комиссия поставки min(0,015% базового, 12,5% стоимости). Кэш резерва: cash (свободный) + lock (залог проданных путов). Доход резерва opt.y(X, i) — доля в день на свободный кэш
   (и lockY × на залог). opt.cc — покрытый колл вместо доли продажи; opt.csp — проданный пут вместо доли покупки из резерва; opt.idle — постоянная продажа путов на часть резерва;
   opt.ov — колл поверх позиции (не вместо продажи). Подробности — в шапках функций ниже. */
const PX = require('./panicx_sim.js');
const FEE = 0.001, UNIT = 10;
const compile = (X, rules) => rules.filter((r) => r.conds.every((cd) => X.ind[cd.ind])).map((r) => ({ act: r.act, p: PX.isP(r), cs: r.conds.map((cd) => [X.ind[cd.ind], cd.op === '<', cd.v]), r }));
function decide(R, j) { for (let q = 0; q < R.length; q++) { const cs = R[q].cs; let ok = true; for (let k = 0; k < cs.length; k++) { const v = cs[k][0][j]; if (!(cs[k][1] ? v < cs[k][2] : v > cs[k][2])) { ok = false; break; } } if (ok) return q; } return -1; }
// ---------- Блэк ----------
function ncdf(x) { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989422804014327 * Math.exp(-x * x / 2); const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x > 0 ? 1 - p : p; }
function black(cp, F, K, s, T) { if (!(T > 0) || !(s > 0)) return Math.max(0, cp === 'C' ? F - K : K - F); const v = s * Math.sqrt(T), d1 = (Math.log(F / K) + v * v / 2) / v, d2 = d1 - v; return cp === 'C' ? F * ncdf(d1) - K * ncdf(d2) : K * ncdf(-d2) - F * ncdf(-d1); }
const OFEE = 0.0003, DFEE = 0.00015, CAP = 0.125;
/* цена одной монеты-опциона: { mid, bid, ask, z, iv } ; K — страйк, d — дней до экспирации */
function quote(o, X, i, cp, K, d) {
  const S = X.c[i], T = d / 365, b = o.basis ? o.basis(X, i) : 0, F = S * Math.exp(b * T), a = o.iv(X, i, 0, cp, d), z = Math.log(K / F) / (a * Math.sqrt(T)), s = o.iv(X, i, z, cp, d);
  const mid = black(cp, F, K, s, T), sp = o.spr ? o.spr(z, cp, d) : 0, fee = Math.min(OFEE * S, CAP * mid);
  return { mid, bid: Math.max(0, mid * (1 - sp) - fee), ask: mid * (1 + sp) + fee, z, iv: s, F };
}
function edge(X, S, lag, part = 'full', pol = null, opt = null, rec = null) {
  let a0 = 0, b = X.n; if (part === 'h1') b = Math.floor(X.n / 2); if (part === 'h2') a0 = Math.floor(X.n / 2);
  if (opt && opt.from != null) a0 = Math.max(a0, opt.from(X)); // старт с даты (период с настоящим DVOL)
  const c = X.c, R = compile(X, S.rules), I = X.ind, o = opt || {};
  let cash = 0, lock = 0, units = 0, du = 0, st = { owed: 0, spent: 0, r0: 0, ep: -1 };
  const puts = [], calls = []; let lmS = null; // проданные: { n — монет, K, e — день экспирации, kind }
  const D = rec || null; // диагностика: { prem, pay, fee, nP, nC, asP, asC, ... }
  const on = (i) => !o.off || !o.off(X, i); // механизм выключен в окне (без эпизода) — новые опционы не продаются
  const covered = () => calls.reduce((s, x) => s + x.n, 0);
  // выкуп (закрытие) проданных опционов по аску: часть f каждой позиции из списка L
  const buyBack = (L, i, f, cp) => { let cost = 0; for (const x of L) { if (!(x.n > 0)) continue; const n = x.n * f, d = Math.max(0, x.e - i); const q = quote(o, X, i, cp, x.K, d); cost += n * q.ask; x.n -= n; if (cp === 'P') { const fr = x.coll * f; x.coll -= fr; lock -= fr; cash += fr; } } cash -= cost; if (D) D.bb = (D.bb || 0) + cost; return cost; };
  const w = pol && pol.wick ? pol.wick : null, wfee = w && w.fee != null ? w.fee : FEE;
  const wk = w ? { jj: NaN, done: null, lv: null, amt: null, mu: 1 } : null;
  const wickStep = (i, j, before) => {
    if (!(j >= 0 && I.age[j] > (w.age || 60))) return;
    const ev = w.every || 1, jj = ev > 1 ? j - ((I.t[j] + (w.phase || 0)) % ev) : j, j0 = Math.max(0, jj);
    if (jj !== wk.jj) { wk.jj = jj; wk.ref = c[j0]; wk.lv = w.lv; wk.done = new Uint8Array(wk.lv.length); if (w.size === 'place') wk.amt = wk.lv.map(([, fr]) => fr * before); }
    for (let q = 0; q < wk.lv.length; q++) {
      if (w.once && wk.done[q]) continue;
      const k = wk.lv[q][0], fr = wk.lv[q][1], lim = wk.ref * (1 - k);
      if (!(X.l[i] <= lim && cash > 0)) continue;
      const amt = w.size === 'place' ? Math.min(cash, wk.amt[q]) : fr * cash;
      if (!(amt > 0)) continue;
      units += (amt * (1 - wfee)) / lim; cash -= amt; wk.done[q] = 1;
    }
  };
  for (let i = a0; i < b; i++) {
    const p = c[i], j = i - 1 - lag; du += (UNIT * (1 - FEE)) / p;
    if (o.y) { cash *= 1 + o.y(X, i); if (o.lockY) lock *= 1 + o.lockY * o.y(X, i); }
    // 1) экспирация проданных опционов (расчёт по закрытию дня i)
    for (const x of puts) if (x.n > 0 && x.e === i) {
      const itm = p < x.K; cash += x.coll; lock -= x.coll; if (itm && x.tag === 'po') st.owed = Math.max(0, st.owed - x.coll); // пут на долг паники исполнился — долг потрачен
      if (itm) { const pay = (x.K - p) * x.n, df = Math.min(DFEE * p * x.n, CAP * pay); cash -= pay + df; if (D) { D.pay = (D.pay || 0) + pay + df; D.asP = (D.asP || 0) + 1; }
        if (o.assign !== 'cash') { const amt = Math.min(cash, x.n * p); units += (amt * (1 - FEE)) / p; cash -= amt; } } // «поставка»: на остаток залога куплены монеты по рынку
      x.n = 0;
    }
    for (const x of calls) if (x.n > 0 && x.e === i) {
      if (p > x.K) { const pay = (p - x.K) * x.n, df = Math.min(DFEE * p * x.n, CAP * pay); if (D) { D.payC = (D.payC || 0) + pay + df; D.asC = (D.asC || 0) + 1; }
        if (o.ccSettle === 'keep') cash -= pay + df; // доплатить из резерва, монеты остаются (если хватает)
        else { const u = Math.min(units, x.n); units -= u; cash += u * p * (1 - FEE) - pay - df; } } // продать монеты по рынку, отдать разницу = продажа по страйку
      else if (x.fill) { const u = Math.min(units, x.n); units -= u; cash += u * p * (1 - FEE); if (D) D.fillC = (D.fillC || 0) + 1; } // fill: колл не исполнен — продажа сигнала доделывается спотом в день экспирации
      x.n = 0;
    }
    if (cash < 0) { const u = Math.min(units, -cash / p / (1 - FEE)); units -= u; cash += u * p * (1 - FEE); } // не хватило кэша — продать монеты
    for (let k = puts.length - 1; k >= 0; k--) if (!(puts[k].n > 1e-12)) puts.splice(k, 1);
    for (let k = calls.length - 1; k >= 0; k--) if (!(calls[k].n > 1e-12)) calls.splice(k, 1);
    // 2) правило дня (как в движке)
    const q = j >= 0 ? decide(R, j) : -2;
    let before = cash; if (o.sizeLock && lock > 0) before += lock; // размер покупок — от всего резерва (вкл. залог) или от свободного
    const a0_ = q >= 0 ? R[q].act : q === -2 ? 1 : S.base;
    const a = pol && pol.c7_act && q >= 0 ? pol.c7_act({ X, i, j, a: a0_, q, r: R[q].r }) : a0_;
    cash += UNIT;
    if (pol && j >= 0 && I.pday[j] === 1 && st.ep !== j) st = { owed: 0, spent: 0, r0: before, ep: j, oo: st.oo || 0 };
    if (wk && w.first) wickStep(i, j, before);
    if (a < 0) {
      let f = -a; // доля позиции к продаже
      // покрытый колл вместо части продажи: φ·f позиции — продать колл, остальное — спот
      const cc = o.cc && on(i) && j >= 0 && (!o.cc.when || o.cc.when(X, j, a, R[q].r)) ? o.cc : null;
      if (cc) {
        const free = units - covered(), nC = Math.min(free, cc.phi * f * units);
        if (nC > 0) { const d = cc.d, K = p * (1 + cc.m), qt = quote(o, X, i, 'C', K, d); cash += nC * qt.bid; calls.push({ n: nC, K, e: i + d, fill: cc.fill }); if (D) { D.prem = (D.prem || 0) + nC * qt.bid; D.nC = (D.nC || 0) + 1; } }
        f = f * (1 - cc.phi);
      }
      let u = f * units, free = units - covered();
      if (u > free) { const need = u - free, cv = covered(); if (cv > 0) buyBack(calls, i, Math.min(1, need / cv), 'C'); } // продать больше свободных — выкупить коллы
      u = Math.min(u, units); const amt = u * p; if (amt > 0) { units -= u; cash += amt * (1 - FEE); }
    } else if (a > 0) {
      let want, pan = false, rel = 0;
      if (pol && pol.buy && q >= 0 && R[q].p) { const share = a - 1, fr = Math.min(share, Math.max(0, pol.buy({ X, j, share, before, st }))); want = UNIT + fr * before; st.owed = Math.min(before + UNIT - want, st.owed + (share - fr) * before); pan = true; }
      else { want = a < 1 ? a * UNIT : UNIT + (a - 1) * before; pan = q >= 0 && R[q].p; }
      if (pol && pol.release && st.owed > 0 && j >= 0) { const k = pol.release({ X, j, before, st }); if (k > 0) { rel = Math.min(1, k) * st.owed; st.owed -= rel; } }
      if (pol && pol.extra && j >= 0) { const k = pol.extra({ X, j, before, st }); if (k > 0) rel += Math.min(1, k) * before; }
      let tot = want + rel;
      // проданный пут вместо части покупки из резерва (только сверх взноса): ψ·(tot − UNIT) — под залог
      const cs = o.csp && on(i) && j >= 0 && tot > UNIT + 1e-9 && (!o.csp.when || o.csp.when(X, j, a, q >= 0 ? R[q].r : null)) ? o.csp : null;
      if (cs) {
        const A = Math.min(cs.psi * (tot - UNIT), Math.max(0, cash - UNIT));
        if (A > 0) { const d = cs.d, K = p * (1 - cs.m), n = A / K, qt = quote(o, X, i, 'P', K, d); cash -= A; lock += A; cash += n * qt.bid; puts.push({ n, K, e: i + d, coll: A }); if (D) { D.prem = (D.prem || 0) + n * qt.bid; D.nP = (D.nP || 0) + 1; } tot -= A; }
      }
      if (tot > cash && lock > 0 && o.unlock) { const need = tot - cash; const L = puts.reduce((s, x) => s + x.coll, 0); buyBack(puts, i, Math.min(1, need / L), 'P'); }
      const amt = Math.min(Math.max(0, cash), tot); units += (amt * (1 - FEE)) / p; cash -= amt;
      if (pan || rel) st.spent += amt - UNIT;
    }
    if (wk && !w.first) wickStep(i, j, before);
    // 2б) путы на панике: в день покупки из резерва (a > 1) — продать путы на долю ψ оставшегося свободного резерва (без долга отложенной паники при protect)
    const pp = o.pp;
    if (pp && on(i) && j >= 0 && a > 1 && (!pp.when || pp.when(X, j, i)) && !(pp.once && puts.some((x) => x.n > 0 && x.tag === 'pp'))) {
      const base_ = Math.max(0, cash - (pp.protect ? Math.max(0, st.owed) : 0)), tgt = pp.psi * base_;
      if (tgt > 0) { const d = pp.d, K = p * (1 - pp.m), n = tgt / K, qt = quote(o, X, i, 'P', K, d);
        cash -= tgt; lock += tgt; cash += n * qt.bid; puts.push({ n, K, e: i + d, coll: tgt, tag: 'pp' }); if (D) { D.prem = (D.prem || 0) + n * qt.bid; D.nP = (D.nP || 0) + 1; } }
    }
    // 2в) путы на долг отложенной паники: долг st.owed (деньги, отложенные правилом паники) — продать путы на долю ψ долга (раз в окно, пока нет открытых)
    const po = o.po;
    if (po && on(i) && j >= 0 && st.owed > 0 && (!po.when || po.when(X, j, i)) && !puts.some((x) => x.n > 0 && x.tag === 'po')) {
      const tgt = Math.min(Math.max(0, cash), po.psi * st.owed);
      if (tgt > 0) { const d = po.d, K = p * (1 - po.m), n = tgt / K, qt = quote(o, X, i, 'P', K, d);
        cash -= tgt; lock += tgt; cash += n * qt.bid; puts.push({ n, K, e: i + d, coll: tgt, tag: 'po' }); if (D) { D.prem = (D.prem || 0) + n * qt.bid; D.nP = (D.nP || 0) + 1; D.poN = (D.poN || 0) + 1; } }
    }
    // 3) постоянная продажа путов на часть свободного резерва (не трогая долг отложенной паники)
    const id = o.idle;
    if (id && on(i) && j >= 0 && ((I.t[i] + (id.phase || 0)) % id.every === 0) && (!id.when || id.when(X, j, i))) {
      const avail = Math.max(0, cash - (id.protect ? Math.max(0, st.owed) : 0)), full_ = id.rho * (avail + lock) - lock, tgt = Math.min(avail, id.ladder ? Math.min(full_, (id.rho * id.every * (avail + lock)) / id.d) : full_); // ladder: транш ρ·every/d раз в every дней (лесенка, без зависимости от фазы при every = 1) // доля ρ резерва (с уже заложенным) под путы
      if (tgt > 0) { const d = id.d, K = p * (1 - id.m), n = tgt / K, qt = quote(o, X, i, 'P', K, d);
        if (n * qt.bid > (id.minPrem || 0) * tgt) { cash -= tgt; lock += tgt; cash += n * qt.bid; puts.push({ n, K, e: i + d, coll: tgt }); if (D) { D.prem = (D.prem || 0) + n * qt.bid; D.nP = (D.nP || 0) + 1; D.idleN = (D.idleN || 0) + 1; } } }
    }
    // 3б) контроль «лимитная заявка вместо пута»: раз в every дней при условии — заявка на покупку по p·(1 − m) на ρ резерва, живёт d дней (исполнение по минимуму дня)
    const lm = o.lim;
    if (lm) {
      if (lmS && lmS.e < i) lmS = null;
      if (lmS && i > lmS.i0 && X.l[i] <= lmS.K && cash > 0) { const amt = Math.min(cash, lmS.amt); units += (amt * (1 - FEE)) / lmS.K; cash -= amt; if (D) D.limN = (D.limN || 0) + 1; lmS = null; }
      if (!lmS && on(i) && j >= 0 && (I.t[i] % lm.every === 0) && (!lm.when || lm.when(X, j, i))) lmS = { K: p * (1 - lm.m), amt: lm.rho * Math.max(0, cash - st.owed), e: i + lm.d, i0: i };
    }
    // 4) колл поверх позиции (оверлей): доля θ свободных монет, раз в every дней, при условии
    const ov = o.ov;
    if (ov && on(i) && j >= 0 && (I.t[i] % ov.every === 0) && (!ov.when || ov.when(X, j, i))) {
      const nC = ov.theta * units - covered();
      if (nC > 0) { const d = ov.d, K = p * (1 + ov.m), qt = quote(o, X, i, 'C', K, d); cash += nC * qt.bid; calls.push({ n: nC, K, e: i + d }); if (D) { D.prem = (D.prem || 0) + nC * qt.bid; D.nC = (D.nC || 0) + 1; } }
    }
    if (pol && j >= 0 && I.pend[j]) st.owed = 0;
    if (D && D.tr) { let lb = 0; for (const x of puts) if (x.n > 0) lb += x.n * quote(o, X, i, 'P', x.K, Math.max(0, x.e - i)).mid; for (const x of calls) if (x.n > 0) lb += x.n * quote(o, X, i, 'C', x.K, Math.max(0, x.e - i)).mid; D.tr.push([i, cash, lock, units, lb]); }
  }
  // конец: открытые опционы закрыть по mid (обязательства)
  const pe = c[b - 1]; let liab = 0;
  for (const x of puts) if (x.n > 0) liab += x.n * quote(o, X, b - 1, 'P', x.K, Math.max(0, x.e - (b - 1))).mid;
  for (const x of calls) if (x.n > 0) liab += x.n * quote(o, X, b - 1, 'C', x.K, Math.max(0, x.e - (b - 1))).mid;
  const dca = du * pe, fin = units * pe + cash + lock - liab;
  return { e: (fin / dca - 1) * 100, lg: Math.log(fin / dca) };
}
module.exports = { edge, black, quote, ncdf, compile, decide };
