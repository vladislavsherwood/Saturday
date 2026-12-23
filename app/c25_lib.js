/* c25: общие помощники поверх c24_lib.js (данные, движок, база не меняются; логи — scratchpad/c25/).
   V(o) — как в c24 (act(a, ctx) — множитель поверх, win — окно без изменения). mul(a, m) — покупка ×m (доля резерва) или продажа ×m.
   run(имя, список) — { nm, o, m: 'full' | 'cut' }: 'cut' — только подбор: монеты g (по умолчанию отбор), ряд обрезан днём end; T = средний Δ лога по монетам, где вариант хоть раз меняет решение (и по всем).
   ser(имя) / put — ряды монеты по дате; coinSeries(X) → данные плеча. */
const Q = require('./c24_lib.js'), fs = require('fs'), cp = require('child_process'); const { B, C, P, PF, T, L, sg, F75p } = Q; const L1 = B.L1;
const D = Q.D.replace('c24', 'c25'); fs.mkdirSync(D, { recursive: true });
const mul = (a, m) => (a > 1 ? 1 + Math.min(1, (a - 1) * m) : a < 0 ? Math.max(-1, a * m) : a);
const log = (name) => { const f = D + name + '.txt'; fs.writeFileSync(f, ''); return (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(f, s + '\n'); }; };
const CUTW = new Map();
function cutX(X, end) { const k = X.grp + '/' + X.name + '|' + end; if (!CUTW.has(k)) { let n = 0; while (n < X.n && X.t[n] <= end) n++; CUTW.set(k, n > 60 ? Object.assign(Object.create(null), X, { n, full: X }) : null); } return CUTW.get(k); }
const base0 = new Map();
const eLag = (X, S, pol, lags) => Math.min(...lags.map((l) => L1(P.edge(X, S, l, 'full', false, pol).e)));
function cut(v, { end = '2024-06-30', groups = ['sel'], lags = [0, 1], from } = {}) {
  const e = T(end), r = []; for (const g of groups) for (const X0 of L.G[g]) { const X = cutX(X0, e); if (!X) continue; const k = g + X0.name + end + lags; if (!base0.has(k)) base0.set(k, eLag(X, Q.S0, F75p, lags)); r.push([X0.name, eLag(X, v.S, v.pol, lags) - base0.get(k)]); }
  const ch = r.filter(([, d]) => Math.abs(d) > 1e-9); const mean = (a) => (a.length ? a.reduce((s, [, d]) => s + d, 0) / a.length : 0);
  return { T: mean(r), Tch: mean(ch), up: ch.filter(([, d]) => d > 0).length, dn: ch.filter(([, d]) => d < 0).length, n: r.length, r }; }
// полный прогон: c24-строка + сдвиг на день позже (лаги 1, 2) + доля затронутых стартов
function late(v) { const f = (S, pol) => PF.SF.map((t) => { let w = Infinity; for (const lag of [1, 2]) { const r = B.PT.port(PF.USER, S, pol, { t0: t, lag }); w = Math.min(w, Math.log(r.val / r.inv)); } return w; }); const a = f(Q.S0, F75p), b = f(v.S, v.pol), d = b.map((x, i) => x - a[i]); return { med: PF.q(b, .5) - PF.q(a, .5), up: d.filter((x) => x > 1e-9).length, dn: d.filter((x) => x < -1e-9).length }; }
async function run(name, list, { np = 4, append = false } = {}) {
  if (process.env.C25_SH) { const [k, n] = process.env.C25_SH.split('/').map(Number); for (let i = k; i < list.length; i += n) { const x = list[i], v = Q.V(x.o); let line, num;
      if (x.m === 'cut') { const c = cut(v, x.c || {}); line = `${x.nm.padEnd(56)} T ${sg(c.T)} (на затронутую ${sg(c.Tch)}) лучше/хуже ${c.up}/${c.dn} из ${c.n}`; num = c; }
      else { const r = B.scr(x.nm, v.pol, { S: v.S, quiet: true, w: 46 }); line = r.line; num = { inc: r.r.dseg.all, sx: r.r.sx, n100: r.r.n100.m, nu: r.r.n100.u, nd: r.r.n100.d, h2: r.r.hv.h2, med: r.p.med, p10: r.p.p10, up: r.p.up, dn: r.p.dn }; if (x.late) { const q = late(v); num.late = q; line += ` | на день позже ${sg(q.med)} ${q.up}/${q.dn}`; } }
      process.send({ i, line, x: num }); } process.exit(0); }
  const f = D + name + '.txt'; if (!append) fs.writeFileSync(f, ''); const out = [];
  await Promise.all([...Array(np).keys()].map((k) => new Promise((ok, no) => { const c = cp.fork(process.argv[1], process.argv.slice(2), { env: { ...process.env, C25_SH: `${k}/${np}` }, stdio: ['ignore', 'ignore', 'inherit', 'ipc'] }); c.on('message', (m) => { out[m.i] = m; }); c.on('exit', (e) => (e ? no(new Error('процесс ' + k)) : ok())); })));
  for (const m of out) { if (list.length <= 60) console.log(m.line); fs.appendFileSync(f, m.line + '\n'); } fs.appendFileSync(f, `вариантов ${list.length}\n`); return out.map((m, i) => ({ nm: list[i].nm, ...m.x })); }
module.exports = { ...Q, Q, D, mul, log, cut, cutX, eLag, late, run, L1, main: !process.env.C25_SH };
