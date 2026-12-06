/* c14: копия c11_port.js + pol.lev / pol.dep (как c14_px.edge), поток денег для IRR, кэш решений по (S, c7_act); без новых полей = c11_port. c11: копия c9n_port.js + доход на резерв (pol.h1.grow, как в panicx_sim.edge). c9n: портфельный стенд — монеты портфеля идут по дням вместе (копия panicx_sim.edge в виде пошагового генератора), между днями портфель может
   переносить резерв между монетами и менять взнос монеты. Без переносов и при постоянных взносах итог каждой монеты = panicx_sim.edge (проверка в c9n_r1.js).
   Поддерживается политика основы (pol.buy / release / extra — отложенная паника, pol.wick — ловушка, pol.c7_act — множитель); h1/hv/wickS — нет.
   mk(X, S, lag, i0, pol) → { step(unit) — день i (взнос unit, сделки) → true, пока есть дни; peek() → { q, a } завтрашнего решения;
                             cash/units — геттеры/сеттеры; sold/spent — продано/потрачено из резерва за последний день, $ }. */
const PX = require('./panicx_sim.js'); // (в c11 подменён на c11_px.js через c11_lib)
const FEE = 0.001;
const compile = (X, rules) => rules.filter((r) => r.conds.every((cd) => X.ind[cd.ind])).map((r) => ({ act: r.act, p: PX.isP(r), cs: r.conds.map((cd) => [X.ind[cd.ind], cd.op === '<', cd.v]), r }));
function decide(R, j) { for (let q = 0; q < R.length; q++) { const cs = R[q].cs; let ok = true; for (let k = 0; k < cs.length; k++) { const v = cs[k][0][j]; if (!(cs[k][1] ? v < cs[k][2] : v > cs[k][2])) { ok = false; break; } } if (ok) return q; } return -1; }
const DCW = new WeakMap();
function decCache(X, S, lag, pol, R) {
  let m = DCW.get(X); if (!m) DCW.set(X, (m = new Map())); const key = lag; let arr = m.get(key); if (!arr) m.set(key, (arr = []));
  const ca = pol ? pol.c7_act : null; let e = arr.find((z) => z.S === S && z.ca === ca);
  if (e) return e;
  const q = new Int32Array(X.n), a = new Float64Array(X.n);
  for (let j = 0; j < X.n; j++) { const qq = decide(R, j); q[j] = qq; const a0_ = qq >= 0 ? R[qq].act : S.base; a[j] = pol && pol.c7_act && qq >= 0 ? pol.c7_act({ X, i: j + 1 + lag, j, a: a0_, q: qq, r: R[qq].r }) : a0_; }
  e = { S, pol, ca, q, a }; arr.push(e); if (arr.length > 6) arr.shift(); return e;
}
function mk(X, S, lag, i0, pol, b = X.n, dinit = 0) {
  if (pol && ((pol.h1 && (pol.h1.trade || pol.h1.end)) || pol.hv_sell || pol.hv_after || pol.wickS)) throw new Error('c9n_port: h1/hv/wickS не поддерживаются');
  const c = X.c, R = compile(X, S.rules), I = X.ind;
  let cash = 0, units = 0, du = 0, st = { owed: 0, spent: 0, r0: 0, ep: -1 }, i = i0, inv = 0;
  // c14: плечо и депозит (как c14_px.edge)
  const LV = pol && pol.lev ? pol.lev : null, DP = pol && pol.dep ? pol.dep : null, lvr = LV ? (LV.rate != null ? LV.rate : 0.11) / 365 : 0;
  let debt = 0, lots = [], dep = 0; const ls = LV ? { liq: 0, mn: Infinity, paid: 0, bor: 0, nb: 0, low: 0 } : null, dps = DP ? {} : null;
  const borrow = (bb, px, i, tg = 'x') => { if (!(bb > 0)) return; units += (bb * (1 - FEE)) / px; debt += bb; lots.push({ i, o: bb, p: px, tg }); ls.bor += bb; ls.nb++; };
  const sumX = () => { let s_ = 0; for (const L of lots) if (L.tg === 'x') s_ += L.o; return s_; };
  const payFifo = (x) => { x = Math.min(x, sumX()); if (!(x > 0)) return; debt -= x; let r = x; for (const L of lots) { if (L.tg !== 'x') continue; const y = Math.min(L.o, r); L.o -= y; r -= y; if (r <= 1e-12) break; } lots = lots.filter((L) => L.o > 1e-9); if (debt < 1e-9) { debt = 0; lots = []; } };
  const sellRepay = (fr) => { if (!(debt > 0) || !(fr > 0)) return; const x = Math.min(Math.min(1, fr) * debt, Math.max(0, cash)); if (!(x > 0)) return; const f = x / debt; cash -= x; debt -= x; for (const L of lots) L.o *= 1 - f; if (debt < 1e-9) { debt = 0; lots = []; } };
  const o = { sold: 0, spent: 0, dday: 0 };
  const w = pol && pol.wick ? pol.wick : null, wfee = w && w.fee != null ? w.fee : FEE;
  const wk = w ? { jj: NaN, done: null, base: 0, ref: 0, lv: null, amt: null, lots: [], cool: -1e9 } : null;
  const wickStep = (i, j, before) => {
    if (!(j >= 0 && I.age[j] > (w.age || 60) && (!w.day || w.day(X, i)))) return;
    const ev = w.every || 1, jj = ev > 1 ? j - ((I.t[j] + (w.phase || 0)) % ev) : j, j0 = Math.max(0, jj), cl = w.mode === 'close', tt = w.tt || 0;
    if (jj !== wk.jj) {
      wk.jj = jj; wk.ref = w.ref ? w.ref(X, j0) : c[j0]; wk.lv = typeof w.lv === 'function' ? w.lv(X, j0) : w.lv; wk.done = new Uint8Array(wk.lv.length);
      const mu = (w.mult ? w.mult(X, j0) : 1) * (pol.c7_wick ? pol.c7_wick({ X, j: j0, cash, units, p: c[j0] }) : 1); wk.mu = mu;
      if (w.size === 'place') {
        wk.base = before; wk.amt = wk.lv.map(([, fr]) => fr * mu * before);
        if (w.min) { const mn = (q) => (typeof w.min === 'function' ? w.min(X, wk.ref * (1 - wk.lv[q][0])) : w.min), n = wk.lv.length, ord = w.merge === 'up' ? [...Array(n).keys()].reverse() : [...Array(n).keys()];
          let carry = 0; for (const q of ord) { const x = wk.amt[q] + carry; if (x < mn(q)) { wk.amt[q] = 0; carry = w.merge ? x : 0; } else { wk.amt[q] = x; carry = 0; } } }
      }
    }
    if (i <= wk.cool || (w.pan === 'off' && st.owed > 0)) return;
    for (let q = 0; q < wk.lv.length; q++) {
      if (w.once && wk.done[q]) continue;
      const k = wk.lv[q][0], fr = wk.lv[q][1] * wk.mu, lim = wk.ref * (1 - k), px = cl ? c[i] : lim;
      if (!((cl ? c[i] : X.l[i] / (1 - tt)) <= lim && cash > 0)) continue;
      const avail = w.pan === 'protect' ? Math.max(0, cash - st.owed) : cash;
      const amt = w.size === 'place' ? Math.min(avail, wk.amt[q]) : fr * avail;
      if (!(amt > 0) || (w.min && w.size !== 'place' && amt < (typeof w.min === 'function' ? w.min(X, lim) : w.min))) continue;
      const du_ = (amt * (1 - wfee)) / px; units += du_; cash -= amt; wk.done[q] = 1; o.spent += amt; if (LV && LV.kw) { const kk = LV.kw({ X, i, lv: k, amt }); if (kk > 1) borrow((kk - 1) * amt, px, i); }
      if (w.pan === 'spend') st.owed = Math.max(0, st.owed - amt);
      if (w.exit) wk.lots.push({ u: du_, p: px, i, ref: wk.ref });
      if (w.cool) wk.cool = i + w.cool;
    }
  };
  /* c11: дополнительные ловушки pol.wickX = [w, …] (каждая со своим окном/фазой/опорной ценой; только size 'place', once, без exit/first; исполняются после основной) */
  const WX = pol && pol.wickX ? pol.wickX.map((w2) => ({ w: w2, s: { jj: NaN, done: null, ref: 0, lv: null, amt: null, mu: 1 } })) : null;
  const wickX = (i, j, before) => { for (const { w: w2, s } of WX) {
    if (!(j >= 0 && I.age[j] > (w2.age || 60) && (!w2.day || w2.day(X, i)))) continue;
    const ev = w2.every || 1, jj = ev > 1 ? j - ((I.t[j] + (w2.phase || 0)) % ev) : j, j0 = Math.max(0, jj);
    if (jj !== s.jj) { s.jj = jj; s.ref = w2.ref ? w2.ref(X, j0) : c[j0]; s.lv = typeof w2.lv === 'function' ? w2.lv(X, j0) : w2.lv; s.done = new Uint8Array(s.lv.length); s.mu = (w2.mult ? w2.mult(X, j0) : 1) * (w2.multS ? w2.multS({ X, j: j0, cash, units, p: c[j0] }) : 1); s.amt = s.lv.map(([, fr]) => fr * s.mu * before); }
    for (let q = 0; q < s.lv.length; q++) { if (w2.once && s.done[q]) continue; const lim = s.ref * (1 - s.lv[q][0]); if (!(X.l[i] <= lim && cash > 0)) continue;
      const amt = Math.min(w2.pan === 'protect' ? Math.max(0, cash - st.owed) : cash, s.amt[q]); if (!(amt > 0)) continue; units += (amt * (1 - FEE)) / lim; cash -= amt; s.done[q] = 1; o.spent += amt; if (LV && LV.kwx) { const kk = LV.kwx({ X, i, lv: s.lv[q][0], amt }); if (kk > 1) borrow((kk - 1) * amt, lim, i); } if (w2.log) w2.log.push([X.name, i, s.lv[q][0], amt, lim, c[i]]); } } };
  // решения дня от состояния счёта не зависят — считаются один раз на монету/сдвиг/политику (кэш)
  const DC = decCache(X, S, lag, pol, R);
  const actOf = (ii) => { const j = ii - 1 - lag; if (j < 0) return { q: -2, a: 1, j }; return { q: DC.q[j], a: DC.a[j], j }; };
  o.peek = () => (i < b ? actOf(i) : null);
  o.step = (UNIT) => {
    if (i >= b) return false;
    o.sold = 0; o.spent = 0; o.dday = 0;
    const p = c[i]; du += (UNIT * (1 - FEE)) / p; inv += UNIT;
    if (DP && i === i0 && dinit > 0) { cash += dinit; dep += dinit; o.dday += dinit; }
    if (LV && debt > 0) { const x = debt * lvr; debt += x; ls.paid += x; for (const L of lots) L.o *= 1 + lvr; }
    if (pol && pol.h1 && pol.h1.grow) cash *= pol.h1.grow(X, i, null); // c11: доход на резерв (до взноса и сделок, как panicx_sim)
    const { q, a, j } = actOf(i); let before = cash;
    let dToday = 0;
    if (DP && DP.amt && j >= 0) { dToday = Math.max(0, DP.amt({ X, i, j, q, r: q >= 0 ? R[q].r : null, f: q >= 0 ? R[q].r.f : null, a, cash, units, U: UNIT, inv: inv + dep, dep, s: dps }) || 0);
      if (dToday > 0) { dep += dToday; o.dday += dToday; if (!DP.mode || DP.mode === 'res') { cash += dToday; before = cash; } } }
    cash += UNIT;
    if (LV && LV.rep === 'contrib' && debt > 0) { const x = Math.min(UNIT, cash, sumX()); cash -= x; payFifo(x); }
    if (pol && j >= 0 && I.pday[j] === 1 && st.ep !== j) st = { owed: 0, spent: 0, r0: before, ep: j, oo: st.oo || 0 };
    if (wk && wk.lots.length) {
      for (const L of wk.lots) { if (L.i >= i || !(L.u > 0)) continue; const tg = w.exit.up != null ? L.p * (1 + w.exit.up) : L.ref;
        if (X.h[i] >= tg) { const u = Math.min(L.u, units); units -= u; cash += u * tg * (1 - wfee); o.sold += u * tg * (1 - wfee); L.u = 0; } else if (w.exit.days && i - L.i >= w.exit.days) L.u = 0; }
      wk.lots = wk.lots.filter((L) => L.u > 0);
    }
    if (wk && w.first) wickStep(i, j, before);
    if (q >= 0 && R[q].r.sellU) { const amt = Math.min(units * p, R[q].r.sellU * UNIT); if (amt > 0) { const fr_ = amt / (units * p); units -= amt / p; cash += amt * (1 - FEE); o.sold += amt * (1 - FEE); if (LV) sellRepay(fr_); } }
    else if (a < 0) { const amt = -a * units * p; if (amt > 0) { units -= amt / p; cash += amt * (1 - FEE); o.sold += amt * (1 - FEE); if (LV) sellRepay(-a); if (wk) for (const L of wk.lots) L.u *= 1 + a; } }
    else if (a > 0) {
      let want, pan = false, rel = 0, relO = 0;
      if (pol && pol.buy && q >= 0 && R[q].p) { const share = a - 1, fr = Math.min(share, Math.max(0, pol.buy({ X, j, share, before, st }))); want = UNIT + fr * before; st.owed = Math.min(before + UNIT - want, st.owed + (share - fr) * before); pan = true; }
      else if (pol && pol.other && q >= 0 && pol.other(R[q].r)) { const share = a - 1, fr = Math.min(share, Math.max(0, pol.buyO({ X, j, share, before, st, r: R[q].r }))); want = UNIT + fr * before; st.oo = Math.min(before + UNIT - want, (st.oo || 0) + (share - fr) * before); }
      else { want = a < 1 ? a * UNIT : UNIT + (a - 1) * before; pan = q >= 0 && R[q].p; }
      if (pol && pol.release && st.owed > 0 && j >= 0) { const k = pol.release({ X, j, before, st }); if (k > 0) { rel = Math.min(1, k) * st.owed; st.owed -= rel; } }
      if (pol && pol.releaseO && st.oo > 0 && j >= 0) { const k = pol.releaseO({ X, j, before, st }); if (k > 0) { relO = Math.min(1, k) * st.oo; st.oo -= relO; } }
      if (pol && pol.extra && j >= 0) { const k = pol.extra({ X, j, before, st }); if (k > 0) rel += Math.min(1, k) * before; }
      const amt = Math.min(cash, want + rel + relO); units += (amt * (1 - FEE)) / p; cash -= amt; o.spent += Math.max(0, amt - UNIT);
      if (LV && j >= 0) {
        if (LV.k && (q >= 0 || LV.any)) { const kk = LV.k({ X, i, j, q, r: q >= 0 ? R[q].r : null, f: q >= 0 ? R[q].r.f : null, a, amt, before, st, cash, units, debt }); if (kk > 1) borrow((kk - 1) * (LV.base === 'res' ? Math.max(0, amt - UNIT) : amt), p, i, LV.ktag || 'x'); }
        if (LV.kx && (q >= 0 || LV.any)) { const kk = LV.kx({ X, i, j, q, r: q >= 0 ? R[q].r : null, f: q >= 0 ? R[q].r.f : null, a, amt, before, st, cash, units, debt }); if (kk > 1) borrow((kk - 1) * (LV.base === 'res' ? Math.max(0, amt - UNIT) : amt), p, i, 'x'); }
        if (LV.krel && rel > 0) { const kk = LV.krel({ X, i, j, q, a, rel, amt, st }); if (kk > 1) borrow((kk - 1) * Math.min(rel, amt), p, i); }
        if (LV.nom && q >= 0) { const tg = LV.nom({ X, i, j, q, r: R[q].r, f: R[q].r.f, a, amt }); if (tg > 0) { const E_ = units * p + cash - debt; borrow(Math.min(LV.nomCap || Infinity, tg * E_ - units * p), p, i); } }
      }
      if (pan || rel) st.spent += amt - UNIT;
    }
    if (wk && !w.first) wickStep(i, j, before);
    if (WX) wickX(i, j, before);
    if (DP && dToday > 0) { if (DP.mode === 'buy') units += (dToday * (1 - FEE)) / p; else if (DP.mode === 'late') cash += dToday; }
    if (LV && debt > 0) {
      if (LV.rep === 'res') { const x = Math.min(Math.max(0, cash), sumX()); cash -= x; payFifo(x); }
      if (LV.days != null || LV.ret != null) { for (const L of lots) { if (!(L.o > 0) || L.tg !== 'x') continue; if (!((LV.days != null && i - L.i >= LV.days) || (LV.ret != null && i > L.i && p >= L.p * (1 + LV.ret)))) continue;
          let x = L.o; if (LV.cf !== false) { const y = Math.min(Math.max(0, cash), x); cash -= y; x -= y; } if (x > 0) { const u = Math.min(units, x / (p * (1 - FEE))); units -= u; x -= u * p * (1 - FEE); } debt -= L.o - Math.max(0, x); L.o = Math.max(0, x); }
        lots = lots.filter((L) => L.o > 1e-9); if (debt < 1e-9) { debt = 0; lots = []; } }
      if (debt > 0) { const lvl = (units * X.l[i] * (LV.stress || 1) + Math.max(0, cash)) / debt; if (lvl < ls.mn) ls.mn = lvl; if (lvl <= (LV.ml || 1.1)) ls.low++;
        if (LV.liq !== false && lvl <= (LV.ml || 1.1)) { ls.liq++; cash = Math.max(0, cash + units * X.l[i] * (LV.stress || 1) * (1 - FEE) - debt); units = 0; debt = 0; lots = []; } }
    }
    if (pol && j >= 0 && I.pend[j]) st.owed = 0;
    if (pol && pol.expireO && j >= 0 && st.oo > 0 && pol.expireO({ X, j, st })) st.oo = 0;
    i++; return true;
  };
  Object.defineProperties(o, { cash: { get: () => cash, set: (v) => { cash = v; } }, units: { get: () => units, set: (v) => { units = v; } },
    i: { get: () => i }, inv: { get: () => inv + dep }, inv0: { get: () => inv }, dep: { get: () => dep }, debt: { get: () => debt }, ls: { get: () => ls }, dca: { get: () => du * c[Math.min(i, b) - 1] }, val: { get: () => units * c[Math.max(i0, Math.min(i, b) - 1)] + cash - debt },
    owed: { get: () => st.owed } });
  return o;
}
/* портфель: coins — [{ X, w }] (w — вес взноса), t0 / t1 — календарные дни старта и конца (T), lag, S, pol;
   mech — механизм портфеля (необязательно): { day(ctx) — после всех монет дня (перенос резерва: ctx.st[k].cash += …), unit(ctx, k) → взнос монеты в этот день (по умолчанию w × 10) }.
   Возвращает { val, inv, dca, per: [{ name, val, inv }] }. Монета входит со дня, когда у неё есть цена (≥ t0); если ряд кончился раньше t1 — её стоимость замораживается. */
function port(coins, S, pol, { t0, t1 = Infinity, lag = 0, mech = null, UNIT = 10, flows = false } = {}) {
  // c14: сравнение «заранее»: депозиты политики pol.dep.cmpA на тех же монетах / окне / сдвиге вносятся в резерв в первый день монеты
  const dK = pol && pol.dep && pol.dep.cmpA ? port(coins, S, pol.dep.cmpA, { t0, t1, lag, UNIT }).depK : null;
  const st = coins.map(({ X }, k) => { let a = 0; while (a < X.n && X.t[a] < t0) a++; let b = X.n; while (b > a && X.t[b - 1] > t1) b--; return a < b ? mk(X, S, lag, a, pol, b, dK ? dK[k] : 0) : null; });
  const FL = flows ? [] : null;
  const tmin = Math.max(t0, Math.min(...coins.map(({ X }, k) => (st[k] ? X.t[st[k].i] : Infinity)))), tmax = Math.min(t1, Math.max(...coins.map(({ X }) => X.t[X.n - 1])));
  const ctx = { coins, st, t: 0, UNIT, mem: {} };
  for (let t = tmin; t <= tmax; t++) {
    ctx.t = t; ctx.act = [];
    for (let k = 0; k < coins.length; k++) { const s = st[k]; if (!s || s.i >= coins[k].X.n || coins[k].X.t[s.i] !== t) continue; if (s.i > 0 && coins[k].X.t[s.i] > t1) continue;
      const u = mech && mech.unit ? mech.unit(ctx, k) : coins[k].w * UNIT; s.step(u); ctx.act.push(k); if (FL) FL.push([t, u + s.dday]); }
    if (mech && mech.day) mech.day(ctx);
  }
  let val = 0, inv = 0, dca = 0, inv0 = 0, dep = 0; const per = [], depK = coins.map(() => 0);
  for (let k = 0; k < coins.length; k++) { const s = st[k]; if (!s || !s.inv) continue; val += s.val; inv += s.inv; dca += s.dca; inv0 += s.inv0; dep += s.dep; depK[k] = s.dep; per.push({ name: coins[k].X.name, val: s.val, inv: s.inv, dep: s.dep, debt: s.debt, ls: s.ls }); }
  return { val, inv, dca, per, inv0, dep, depK, flows: FL, tEnd: tmax };
}
module.exports = { mk, port, compile, decide };
