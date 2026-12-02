/* c10d: портфели «на дату» и механизм выхода из умирающих монет.
   port() — копия c9n_port.port с «отстойником» (sink): BTC (купить и держать) или резерв (кэш 0%); итог портфеля = монеты + отстойник.
   Портфель на дату: случайные 8–15 монет из первых N мест рейтинга CMC (без стейблов/обёрток) на последнее воскресенье ≤ старта; жребий p — свой набор на каждый старт.
   Метрика старта — лог(стоимость / вложено) на конец данных (2026-11-12), худший из сдвигов 0/1. Выход: решение по данным дня i (после закрытия), исполнение по закрытию дня i + 1 + lag. */
const Z = require('./c10d_lib.js'); const { N, C, T, coin, topAt, snapIdx, RK, SD, D } = Z;
const PT = require('./c9n_port.js');
const FEE = 0.001;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); if (!s.length) return NaN; const k = (s.length - 1) * p, f = Math.floor(k); return s[f] + (s[Math.min(f + 1, s.length - 1)] - s[f]) * (k - f); };
const BTC = Z.B, BT0 = BTC.t[0];
const btcAt = (t) => BTC.c[Math.max(0, Math.min(BTC.n - 1, t - BT0))];
function port(coins, S, pol, { t0, t1 = Infinity, lag = 0, mech = null, UNIT = 10 } = {}) {
  const st = coins.map(({ X }) => { let a = 0; while (a < X.n && X.t[a] < t0) a++; let b = X.n; while (b > a && X.t[b - 1] > t1) b--; return a < b ? PT.mk(X, S, lag, a, pol, b) : null; });
  const tmin = Math.max(t0, Math.min(...coins.map(({ X }, k) => (st[k] ? X.t[st[k].i] : Infinity)))), tmax = Math.min(t1, Z.TEND);
  const ctx = { coins, st, t: 0, UNIT, lag, sink: { btc: 0, cash: 0, inv: 0 }, mem: {} };
  for (let t = tmin; t <= tmax; t++) {
    ctx.t = t; ctx.act = [];
    for (let k = 0; k < coins.length; k++) { const s = st[k]; if (!s || s.i >= coins[k].X.n || coins[k].X.t[s.i] !== t) continue;
      const u = mech && mech.unit ? mech.unit(ctx, k) : coins[k].w * UNIT; s.step(u); ctx.act.push(k); }
    if (mech && mech.day) mech.day(ctx);
  }
  let val = 0, inv = 0; const per = [];
  for (let k = 0; k < coins.length; k++) { const s = st[k]; if (!s || !s.inv) continue; val += s.val; inv += s.inv; per.push({ name: coins[k].X.name, val: s.val, inv: s.inv }); }
  const te = Math.min(tmax, Z.TEND); val += ctx.sink.btc * btcAt(te) + ctx.sink.cash; inv += ctx.sink.inv;
  return { val, inv, per, sink: ctx.sink, ex: ctx.mem.ex || [] };
}
// набор монет на старт t0 (жребий p): m = 8…15 монет из первых N на дату; монета должна иметь ряд на дату старта
const POOL = new Map();
function poolAt(t0, n) { const key = t0 + ':' + n; if (POOL.has(key)) return POOL.get(key);
  const surv = typeof n === 'string' && n.endsWith('s'), nn = parseInt(n);
  const ids = topAt(t0, nn).filter((id) => { const X = coin(id); return X && X.t[0] <= t0 && X.t[X.n - 1] >= t0 + 7 && (!surv || X.t[X.n - 1] >= Z.TEND - 30); }); POOL.set(key, ids); return ids; }
function pick(t0, n, p, seed = 10) { const ids = poolAt(t0, n), r = rng(seed * 1000003 + p * 7919 + t0), m = Math.min(ids.length, 8 + Math.floor(r() * 8)), idx = new Set(); while (idx.size < m) idx.add(Math.floor(r() * ids.length)); return [...idx].map((k) => ({ X: coin(ids[k]), w: 2 })); }
function starts(a = '2018-01-01', b = '2026-05-15', step = 30) { const o = []; for (let t = T(a); t <= T(b); t += step) o.push(t); return o; }
const SF = starts(), H1END = T('2021-12-31'), H2FROM = T('2022-01-01'), SH1 = starts('2018-01-01', '2021-07-01');
const POLU = N.POLU, S0 = C.mini;
// оценка одного жребия: по каждому старту — лог(стоимость/вложено), худший из сдвигов, для основы и для каждого механизма
function evalDraw(p, mechs, { n = 100, lags = [0, 1], st = SF, h1 = true, seed = 10 } = {}) {
  const out = { base: { full: [], h1: [] } }; for (const nm in mechs) out[nm] = { full: [], h1: [] };
  const one = (coins, t0, t1, mf) => { let w = Infinity; for (const lag of lags) { const r = port(coins, S0, POLU, { t0, t1, lag, mech: mf ? mf() : null }); if (r.inv > 0) w = Math.min(w, Math.log(r.val / r.inv)); } return w; };
  for (const t0 of st) { const coins = pick(t0, n, p, seed); if (coins.length < 3) continue;
    out.base.full.push([t0, one(coins, t0, Infinity, null)]); for (const nm in mechs) out[nm].full.push([t0, one(coins, t0, Infinity, mechs[nm])]);
    if (h1 && t0 <= T('2021-07-01')) { out.base.h1.push([t0, one(coins, t0, H1END, null)]); for (const nm in mechs) out[nm].h1.push([t0, one(coins, t0, H1END, mechs[nm])]); } }
  return out;
}
function summ(e) { const f = e.full.map(([, x]) => x), h2 = e.full.filter(([t]) => t >= H2FROM).map(([, x]) => x), h1 = e.h1.map(([, x]) => x);
  const coh = {}; for (const [t, x] of e.full) { const y = D(t).slice(0, 4), c = y === '2018' ? '2018' : y === '2021' ? '2021' : y === '2022' ? '2022' : y === '2024' || y === '2025' ? '2024-25' : null; if (c) (coh[c] = coh[c] || []).push(x); }
  const cm = {}; for (const c in coh) cm[c] = q(coh[c], 0.5);
  return { med: q(f, 0.5), p10: q(f, 0.1), h1: q(h1, 0.5), h2: q(h2, 0.5), coh: cm, n: f.length }; }
// механизм выхода -------------------------------------------------------------
// rule(X, i) → true, если монета «мертва» по данным дня i. o.act: 'stop' — только прекратить взнос (позиция и резерв монеты работают дальше);
// 'sell' — продать монеты и вывести резерв монеты + прекратить взнос; 'freeze' — прекратить взнос и вывести резерв (монеты держать).
// o.dest: 'btc' | 'cash' | 'others' (взнос — остальным живым монетам по весам; выручка — в резерв остальных по вложенному) | 'othersU' (выручка — покупка монет остальных).
// o.back: правило возврата (X, i) → true — монета снова получает взнос (выручка не возвращается). o.from — правило разрешено только с даты (T).
function exitM(rule, o = {}) { const act = o.act || 'sell', dest = o.dest || 'btc';
  return () => { const dead = new Map(), pend = new Map(); let ex = [];
    const toDest = (ctx, amt, k, contrib) => { if (!(amt > 0)) return; if (contrib) ctx.sink.inv += amt;
      if (dest === 'btc') ctx.sink.btc += (amt * (1 - (contrib ? FEE : FEE))) / btcAt(ctx.t);
      else if (dest === 'cash') ctx.sink.cash += amt;
      else { const ks = ctx.st.map((s, kk) => (s && kk !== k && !dead.has(kk) && s.inv > 0 && s.i < ctx.coins[kk].X.n ? kk : -1)).filter((kk) => kk >= 0);
        if (!ks.length) { ctx.sink.btc += (amt * (1 - FEE)) / btcAt(ctx.t); return; }
        const w = ks.map((kk) => ctx.st[kk].inv), sw = w.reduce((a, b) => a + b, 0);
        ks.forEach((kk, nn) => { const x = (amt * w[nn]) / sw, s = ctx.st[kk], X = ctx.coins[kk].X; if (dest === 'othersU') s.units += (x * (1 - FEE)) / X.c[s.i - 1]; else s.cash += x; }); } };
    return {
      unit(ctx, k) { const w = ctx.coins[k].w * ctx.UNIT; if (!dead.size) return w;
        if (dead.has(k)) { if (dest === 'others' || dest === 'othersU') { // круг 7: если сегодня нет ни одной живой торгуемой монеты — взнос в BTC (вложено то же, что у основы)
            let sl = 0; for (let kk = 0; kk < ctx.coins.length; kk++) { const s = ctx.st[kk], X = ctx.coins[kk].X; if (s && s.i < X.n && X.t[s.i] === ctx.t && !dead.has(kk)) sl++; }
            if (!sl) { ctx.sink.inv += w; ctx.sink.btc += (w * (1 - FEE)) / btcAt(ctx.t); } return 0; }
          toDest(ctx, w, k, true); return 0; }
        if (dest === 'others' || dest === 'othersU') { // взнос мёртвых монет — живым (сумма взносов дня та же)
          let sd = 0, sl = 0; for (let kk = 0; kk < ctx.coins.length; kk++) { const s = ctx.st[kk], X = ctx.coins[kk].X; if (!s || s.i >= X.n || X.t[s.i] !== ctx.t) continue; if (dead.has(kk)) sd += ctx.coins[kk].w; else sl += ctx.coins[kk].w; }
          return sl > 0 ? w * (1 + sd / sl) : w; }
        return w; },
      day(ctx) {
        for (const k of ctx.act) { const s = ctx.st[k], X = ctx.coins[k].X, i = s.i - 1;
          if (pend.has(k) && i >= pend.get(k)) { pend.delete(k); dead.set(k, ctx.t); ex.push({ name: X.name, t: ctx.t, i });
            if (act === 'sell' || act === 'freeze') { const c0 = s.cash; s.cash = 0; let m = c0; if (act === 'sell') { m += s.units * X.c[i] * (1 - FEE); s.units = 0; } let pv = m; for (const z of ctx.st) if (z && z.inv > 0) pv += z.val; ex[ex.length - 1].sh = m / pv; toDest(ctx, m, k, false); } continue; }
          if (dead.has(k)) { if (o.back && o.back(X, i)) { dead.delete(k); } else if (act === 'sell' && (s.units > 0 || s.cash > 0)) { const m = s.cash + s.units * X.c[i] * (1 - FEE); s.cash = 0; s.units = 0; toDest(ctx, m, k, false); } continue; }
          if (!pend.has(k) && (!o.from || ctx.t >= o.from) && (!o.off || ctx.t < o.off[0] || ctx.t > o.off[1]) && rule(X, i)) pend.set(k, i + 1 + ctx.lag); }
        ctx.mem.ex = ex; } }; }; }
// признаки -------------------------------------------------------------------
const I_ = (X, nm, i) => X.ind[nm][i];
function rkBest(X, i, weeks) { const rk = RK[X.id]; if (!rk) return 999; const s = snapIdx(X.t[i]); if (s < 0) return 999; let m = 999; for (let k = Math.max(0, s - weeks + 1); k <= s; k++) m = Math.min(m, rk[k]); return m; }
function rkAgo(X, i, weeks) { const rk = RK[X.id]; if (!rk) return 999; const s = snapIdx(X.t[i]) - weeks; return s >= 0 ? rk[s] : 999; }
module.exports = { Z, port, pick, poolAt, starts, SF, SH1, H1END, H2FROM, evalDraw, summ, exitM, q, rng, rkBest, rkAgo, I_, btcAt };
