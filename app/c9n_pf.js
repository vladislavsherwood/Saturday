/* c9n: протокол портфельных механизмов (круги 2–5). Портфель пользователя (14 монет, веса ETH/SOL 3, USELESS/FARTCOIN 1, остальные 2; LIT — собранный ряд)
   и случайные портфели по 8–15 монет из выборки (sel + ex + rnd + n100, 181 монета; веса равные), старты каждые 30 дней с 2018-01-01 до 2026-05-15 (итог — конец ряда),
   первая половина — старты до 2021-07-01 с концом 2021-12-31, вторая — старты с 2022-01-01 (итог — конец ряда). Сдвиги исполнения 0 и 1: по каждому старту берётся худший.
   Метрика старта — лог(стоимость / вложено). Сравнение механизма с основой (резерв у каждой монеты свой, combo8 по монетам отдельно):
   по портфелю — Δ медианы стартов и Δ худших 10% стартов (p10) в логах; по набору портфелей — среднее и медиана Δ, доля портфелей лучше/хуже, худшие 10% портфелей по Δ. */
const N = require('./c9n_lib.js'), { L, C, K, T } = N; const PT = require('./c9n_port.js');
const U = []; { const seen = new Set(); for (const g of ['sel', 'ex', 'rnd', 'n100']) for (const X of L.G[g]) if (!seen.has(X.name)) { seen.add(X.name); U.push(X); } }
const LIT = K.makeCoin('LIT', 'ohlcv_LIT39125_USD.json', 'alt');
const UW = { ETH: 3, SOL: 3, USELESS: 1, FARTCOIN: 1 };
const USER = [...C.MINE, 'LIT'].map((nm) => ({ X: nm === 'LIT' ? LIT : C.BY[nm], w: UW[nm] || 2 }));
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// «чистая» выборка (круг 4): без монет, у которых > 3 дней с минимумом дня ниже 40% вчерашнего закрытия (сбойные минимумы в данных — ловушка для фитилей «покупает» по ним; 25 монет)
const badWick = (X) => { let w = 0; for (let i = 1; i < X.n; i++) if (X.l[i] < 0.4 * X.c[i - 1]) w++; return w > 3; };
const UC = U.filter((X) => !badWick(X));
function randPorts(n, seed = 9, clean = false) { const V = clean ? UC : U, r = rng(seed), out = []; for (let p = 0; p < n; p++) { const m = 8 + Math.floor(r() * 8), idx = new Set(); while (idx.size < m) idx.add(Math.floor(r() * V.length)); out.push([...idx].map((k) => ({ X: V[k], w: 2 }))); } return out; }
const TEND = Math.max(...U.map((X) => X.t[X.n - 1]));
function starts(a = '2018-01-01', b = '2026-05-15', step = 30) { const o = []; for (let t = T(a); t <= T(b); t += step) o.push(t); return o; }
const SF = starts(), SH1 = starts('2018-01-01', '2021-07-01'), H1END = T('2021-12-31'), H2FROM = T('2022-01-01');
// один портфель, один механизм: лог(стоимость/вложено) по стартам (худший из сдвигов 0/1); mechF() → новый объект механизма на прогон
function evalPort(coins, mechF, { pol = N.POLU, S = C.mini, step = 30, lags = [0, 1], h1 = true } = {}) {
  const st = step === 30 ? SF : starts('2018-01-01', '2026-05-15', step);
  const one = (t0, t1) => { let w = Infinity; for (const lag of lags) { const r = PT.port(coins, S, pol, { t0, t1, lag, mech: mechF ? mechF() : null }); if (r.inv > 0) w = Math.min(w, Math.log(r.val / r.inv)); } return w; };
  const full = st.map((t) => one(t, Infinity)).map((x, k) => [st[k], x]).filter(([, x]) => isFinite(x));
  const hh1 = h1 ? (step === 30 ? SH1 : starts('2018-01-01', '2021-07-01', step)).map((t) => [t, one(t, H1END)]).filter(([, x]) => isFinite(x)) : [];
  return { full, h1: hh1 };
}
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); if (!s.length) return NaN; const k = (s.length - 1) * p, f = Math.floor(k); return s[f] + (s[Math.min(f + 1, s.length - 1)] - s[f]) * (k - f); };
// сводка одного портфеля: медиана, p10 полной истории, медиана h1-окна, медиана стартов h2
function summ(e) { const f = e.full.map(([, x]) => x), h2 = e.full.filter(([t]) => t >= H2FROM).map(([, x]) => x), h1 = e.h1.map(([, x]) => x);
  return { med: q(f, 0.5), p10: q(f, 0.1), h1: q(h1, 0.5), h2: q(h2, 0.5), n: f.length }; }
// механизмы ------------------------------------------------------------------
const relOf = (X, i, w = 180) => { const v = X.ind['rel' + w]; return v ? v[Math.max(0, i - 1)] : NaN; };
// вес для раздачи: вложено в монету × множитель силы exp(g · rel180 / 100) (rel180 — к BTC за 180 дн, %, на день сделки; нет — 1)
const wOf = (ctx, k, g) => { const s = ctx.st[k]; if (!s || !s.inv) return 0; const X = ctx.coins[k].X; const r = g ? relOf(X, s.i, 180) : 0; return s.inv * (g && isFinite(r) ? Math.exp(g * Math.max(-100, Math.min(300, r)) / 100) : 1); };
const live = (ctx) => ctx.st.map((s, k) => (s && s.inv > 0 && s.i < ctx.coins[k].X.n ? k : -1)).filter((k) => k >= 0);
function give(ctx, amt, ks, g, ex = -1) { const w = ks.map((k) => (k === ex ? 0 : wOf(ctx, k, g))), sw = w.reduce((a, b) => a + b, 0); if (!(sw > 0) || !(amt > 0)) return 0; ks.forEach((k, n) => { ctx.st[k].cash += (amt * w[n]) / sw; }); return amt; }
const M = {
  // перенос доли s выручки каждой продажи в резервы монет портфеля (по вложенному × силе к BTC; сама монета тоже получает свою долю, если self)
  spill: (s, g = 0, self = true) => () => ({ day(ctx) { const ks = live(ctx); for (const k of ctx.act) { const st = ctx.st[k]; const m = s * st.sold; if (m > 0 && st.cash >= m) { st.cash -= m; give(ctx, m, ks, g, self ? -1 : k); } } } }),
  // общий резерв: каждый день весь резерв портфеля делится по вложенному × силе
  pool: (g = 0) => () => ({ day(ctx) { const ks = live(ctx); let tot = 0; for (const k of ks) { tot += ctx.st[k].cash; ctx.st[k].cash = 0; } give(ctx, tot, ks, g); } }),
  // «дно-заём»: если завтра у монеты покупка из резерва (a > 1; strong — ещё и ≥ 3 правил покупки), ей переходит доля lam резерва монет без такой покупки
  bottom: (lam, strong = false) => () => ({ day(ctx) { const ks = live(ctx), B = [], I = [];
      for (const k of ks) { const pk = ctx.st[k].peek(); if (!pk) continue; const X = ctx.coins[k].X; const sig = pk.a > 1 && (!strong || X.ind.c8_nbuy[pk.j] > 2.5); if (sig) B.push(k); else if (pk.a >= 0 && pk.a <= 1) I.push(k); }
      if (!B.length || !I.length) return; let m = 0; for (const k of I) { const x = lam * ctx.st[k].cash; ctx.st[k].cash -= x; m += x; } give(ctx, m, B, 0); } }),
  // мягкий общий резерв: каждый день доля rho резерва каждой монеты уходит в котёл и делится по вложенному × силе (rho 1 = pool); minAge — участвуют только монеты старше minAge дн
  poolS: (rho, g = 0, minAge = 0) => () => ({ day(ctx) { const ks = live(ctx).filter((k) => { const X = ctx.coins[k].X, s = ctx.st[k]; return X.ind.age[Math.min(X.n - 1, s.i - 1)] >= minAge; }); if (ks.length < 2) return;
      let tot = 0; for (const k of ks) { const x = rho * ctx.st[k].cash; ctx.st[k].cash -= x; tot += x; } give(ctx, tot, ks, g); } }),
  // уравнитель на дне: если завтра покупка из резерва у ≥ 2 монет, их резервы выравниваются по вложенному (× сила) — монеты с полным резервом делятся с пустыми
  eqbot: (g = 0) => () => ({ day(ctx) { const B = []; for (const k of live(ctx)) { const pk = ctx.st[k].peek(); if (pk && pk.a > 1) B.push(k); } if (B.length < 2) return;
      let tot = 0; for (const k of B) { tot += ctx.st[k].cash; ctx.st[k].cash = 0; } give(ctx, tot, B, g); } }),
  // перекрёстный импульс взноса: раз в every дней веса взноса = базовый × clamp(exp(g · (лог-рост монеты за w дн − медиана портфеля)), 1/c, c), сумма взносов дня та же
  xmom: (g, w = 90, every = 30, cl = 2) => () => { let f = null, last = -1e9; return { unit(ctx, k) {
      if (ctx.t - last >= every || !f) { last = ctx.t; const ks = live(ctx).concat(ctx.act).filter((v, n, a) => a.indexOf(v) === n); const r = {};
        for (let kk = 0; kk < ctx.coins.length; kk++) { const s = ctx.st[kk]; if (!s) continue; const X = ctx.coins[kk].X, i = s.i - 1; if (i - w >= 0 && i < X.n) r[kk] = Math.log(X.c[i] / X.c[i - w]); }
        const vals = Object.values(r), md = vals.length ? q(vals, 0.5) : 0; f = {}; for (const kk in r) f[kk] = Math.max(1 / cl, Math.min(cl, Math.exp(g * (r[kk] - md)))); }
      // нормировка: сумма взносов активных монет = сумма базовых
      if (!ctx.norm || ctx.norm.t !== ctx.t) { let sb = 0, sf = 0; for (let kk = 0; kk < ctx.coins.length; kk++) { const s = ctx.st[kk], X = ctx.coins[kk].X; if (!s || s.i >= X.n || X.t[s.i] !== ctx.t) continue; const fb = f[kk] != null ? f[kk] : 1; sb += ctx.coins[kk].w; sf += ctx.coins[kk].w * fb; } ctx.norm = { t: ctx.t, k: sf > 0 ? sb / sf : 1 }; }
      return ctx.coins[k].w * ctx.UNIT * (f[k] != null ? f[k] : 1) * ctx.norm.k; } }; },
  // взнос по прогнозу модели (круг 8): как xmom, но оценка монеты — перцентиль прогноза модели ind (ml_linx_90 …) на вчера, к медиане портфеля
  xml: (ind, g, every = 30, cl = 2) => () => { let f = null, last = -1e9; return { unit(ctx, k) {
      if (ctx.t - last >= every || !f) { last = ctx.t; const r = {};
        for (let kk = 0; kk < ctx.coins.length; kk++) { const s = ctx.st[kk]; if (!s) continue; const X = ctx.coins[kk].X, i = s.i - 1, a = X.ind[ind]; if (a && i >= 0 && i < X.n && isFinite(a[i])) r[kk] = a[i]; }
        const vals = Object.values(r), md = vals.length ? q(vals, 0.5) : 0; f = {}; for (const kk in r) f[kk] = Math.max(1 / cl, Math.min(cl, Math.exp(g * (r[kk] - md)))); }
      if (!ctx.norm || ctx.norm.t !== ctx.t) { let sb = 0, sf = 0; for (let kk = 0; kk < ctx.coins.length; kk++) { const s = ctx.st[kk], X = ctx.coins[kk].X; if (!s || s.i >= X.n || X.t[s.i] !== ctx.t) continue; const fb = f[kk] != null ? f[kk] : 1; sb += ctx.coins[kk].w; sf += ctx.coins[kk].w * fb; } ctx.norm = { t: ctx.t, k: sf > 0 ? sb / sf : 1 }; }
      return ctx.coins[k].w * ctx.UNIT * (f[k] != null ? f[k] : 1) * ctx.norm.k; } }; },
  // мягкая ребалансировка: раз в every дней доля rho разрыва стоимости монеты (монеты + резерв) к доле по вложенному закрывается обменом монет (комиссия 0,1% с каждой стороны)
  reb: (rho, every = 91) => () => { let last = -1e9; return { day(ctx) { if (ctx.t - last < every) return; last = ctx.t; const ks = live(ctx); if (ks.length < 2) return;
      const v = ks.map((k) => ctx.st[k].val), si = ks.reduce((a, k) => a + ctx.st[k].inv, 0), V = v.reduce((a, b) => a + b, 0); let pot = 0;
      ks.forEach((k, n) => { const d = rho * ((V * ctx.st[k].inv) / si - v[n]); if (d < 0) { const s = ctx.st[k], X = ctx.coins[k].X, p = X.c[s.i - 1], du = Math.min(s.units, -d / p); s.units -= du; pot += du * p * 0.999; } });
      const need = ks.map((k, n) => Math.max(0, rho * ((V * ctx.st[k].inv) / si - v[n]))), sn = need.reduce((a, b) => a + b, 0);
      if (sn > 0) ks.forEach((k, n) => { if (need[n] > 0) { const s = ctx.st[k], X = ctx.coins[k].X, p = X.c[s.i - 1]; s.units += ((pot * need[n]) / sn) * 0.999 / p; } }); } }; },
};
// механизм, выключенный в окне дат [a, b] (проверка «без эпизода»)
M.off = (mf, a, b) => () => { const m = mf(), ta = T(a), tb = T(b); return { day: m.day ? (ctx) => { if (ctx.t < ta || ctx.t > tb) m.day(ctx); } : undefined,
  unit: m.unit ? (ctx, k) => { const u = m.unit(ctx, k); return ctx.t < ta || ctx.t > tb ? u : ctx.coins[k].w * ctx.UNIT; } : undefined }; };
module.exports = { UC, badWick, N, U, USER, LIT, randPorts, evalPort, summ, q, M, SF, SH1, H1END, H2FROM, starts, TEND };
