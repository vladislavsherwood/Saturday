/* c10b круг 9: combo8 + ловушка для фитилей с долями ×1,5 (W15) на чистой выборке по полному критерию (research/c10b_journal.md, круг 9).
   Части (аргумент): main — кандидат, плато, без эпизодов, возрастной вариант; mine — монеты пользователя и разбор FARTCOIN; pf — портфель пользователя (c9n_pf).
   Лог scratchpad/c10b/r9_<часть>.txt */
const fs = require('fs');
const N = require('./c9n_lib.js'), { L, C, P, K } = N;
const CL = require('./c10b_clean.js');
const part = process.argv[2] || 'main';
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10b/';
const OUT = LOG + 'r9_' + part + '.txt'; fs.writeFileSync(OUT, ''); const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(OUT, s + '\n'); };
const C8 = N.C8, polW = C.polW, W = polW.wick, T = N.T;
const CLEAN = CL.apply(L.G, { mode: 'drop' }); P.setBaseline(C8, polW);
const wk = (o) => ({ ...polW, wick: { ...W, ...o } });
const sc = (m, lv = W.lv) => lv.map(([k, f]) => [k, +(f * m).toFixed(6)]);
const W15 = wk({ lv: sc(1.5) });
// возрастной вариант: ×1,5 только у монет старше A дней (по дню выставления заявок)
const ageW = (A, m = 1.5) => wk({ mult: (X, jj) => (X.ind.age[jj] > A ? m : 1) });
// без эпизода: в окне [a, b] доли как у combo8
const offW = (a, b, m = 1.5) => { const ta = T(a), tb = T(b); return wk({ mult: (X, jj) => { const t = X.ind.t[jj]; return t >= ta && t <= tb ? 1 : m; } }); };
const L1 = (e) => Math.log1p(e / 100), sg = (x) => (x >= 0 ? '+' : '') + x.toFixed(3);
const E = (X, pol, lag) => P.edge(X, C8, lag, 'full', false, pol).e;
const EW = (X, pol) => Math.min(E(X, pol, 0), E(X, pol, 1));
log(`чистая выборка: исключено ${CLEAN.excluded.length}; группы ${['sel', 'ex', 'rnd'].map((g) => L.G[g].length).join('/')} / n100 ${L.G.n100.length}`);
const row = (nm, pol) => { const x = C.run(nm, C8, pol, { w: 34 }); log(x.s + (x.w ? ' || строгая: ' + x.w : '')); return x; };

if (part === 'main') {
  log('\n=== кандидат и плато (к combo8 + polW) ===');
  row('W15: доли ×1,5', W15);
  for (const m of [1.25, 1.75, 2]) row(`доли ×${m}`, wk({ lv: sc(m) }));
  row('×1,5, уровни −20/−35/−50', wk({ lv: sc(1.5, [[0.2, 0.15], [0.35, 0.25], [0.5, 0.35]]) }));
  row('×1,5, уровни −30/−45/−65', wk({ lv: sc(1.5, [[0.3, 0.15], [0.45, 0.25], [0.65, 0.35]]) }));
  row('×1,5, раз в 2 дня', wk({ lv: sc(1.5), every: 2 }));
  row('×1,5, раз в 4 дня', wk({ lv: sc(1.5), every: 4 }));
  log('\n=== без эпизода (в окне доли combo8) ===');
  for (const [e, [a, b]] of Object.entries(N.EPS)) row(`W15 без ${e}`, offW(a, b));
  log('\n=== запасной вариант: ×1,5 только у монет старше A дней ===');
  for (const A of [180, 365, 540]) row(`W15 возраст > ${A}`, ageW(A));
}

if (part === 'mine') {
  const BY = {}; for (const g of ['sel', 'ex', 'rnd', 'n100', 'mine']) for (const X of L.G[g]) BY[X.name] = BY[X.name] || X;
  const LIT = K.makeCoin('LIT', 'ohlcv_LIT39125_USD.json', 'alt');
  const coins = [...C.MINE.map((nm) => BY[nm]).filter(Boolean), LIT];
  const VS = [['combo8', polW], ['W15', W15], ['×1,25', wk({ lv: sc(1.25) })], ['W15 возраст>365', ageW(365)]];
  log('=== монеты пользователя: % к DCA (худший сдвиг 0/1), вся история | с 2025-01-01 с нуля === ' + VS.map((v) => v[0]).join(' / '));
  const acc = VS.map(() => [0, 0]);
  for (const X of coins) {
    const full = VS.map(([, p]) => EW(X, p));
    const Y = X.t[0] < T('2025-01-01') ? C.A.cut(X, '2025-01-01') : null, rec = Y ? VS.map(([, p]) => EW(Y, p)) : null;
    full.forEach((v, k) => { acc[k][0] += L1(v) - L1(full[0]); if (rec) acc[k][1] += L1(rec[k]) - L1(rec[0]); });
    log(`${X.name.padEnd(9)} ${full.map((v, k) => Math.round(v) + (k ? ` (${sg(L1(v) - L1(full[0]))})` : '')).join(' / ')} | ${rec ? rec.map((v, k) => Math.round(v) + (k ? ` (${sg(L1(v) - L1(rec[0]))})` : '')).join(' / ') : '—'}`);
  }
  log('сумма Δ лога по 14 монетам: ' + VS.slice(1).map((v, k) => `${v[0]} ${sg(acc[k + 1][0])} | с 2025 ${sg(acc[k + 1][1])}`).join(' ; '));
  // разбор FARTCOIN: сделки ловушки (сдвиги 0 и 1) у combo8 и W15, итог по сдвигам
  const F = BY.FARTCOIN; log(`\n=== FARTCOIN: история ${L.day(F.t[0])} … ${L.day(F.t[F.n - 1])} (${F.n} дн), группа ${F.grp || '?'} ===`);
  for (const lag of [0, 1]) {
    for (const [nm, p0] of [['combo8', polW], ['W15', W15]]) {
      const lg = []; const p = { ...p0, wick: { ...p0.wick, log: lg } }; const e = E(F, p, lag);
      log(`сдвиг ${lag} ${nm}: ${Math.round(e)}% к DCA; исполнений ${lg.length}: ` + lg.map(([, i, k, amt, lim, cl]) => `${L.day(F.t[i])} −${Math.round(k * 100)}% $${amt.toFixed(1)} по ${lim.toPrecision(3)} (закр ${cl.toPrecision(3)})`).join('; '));
    }
  }
  // где теряет: по сдвигу 0/1 доход по годам (лог к DCA на конец года, обрезка ряда)
  for (const lag of [0, 1]) { const out = [];
    for (const y of ['2025-06-30', '2025-09-30', '2025-10-31', '2025-12-31', '2026-03-31', '2026-06-30', '2026-09-30']) { const j = F.ind.t.findIndex((t) => t > T(y)); if (j < 0) continue;
      const Fc = { ...F, n: j, c: F.c.slice(0, j), h: F.h.slice(0, j), l: F.l.slice(0, j), ind: {} }; for (const k in F.ind) Fc.ind[k] = F.ind[k].slice ? F.ind[k].slice(0, j) : F.ind[k]; Fc.t = Fc.ind.t;
      const a = P.edge(Fc, C8, lag, 'full', false, polW).e, b = P.edge(Fc, C8, lag, 'full', false, W15).e; out.push(`${y}: ${Math.round(a)} → ${Math.round(b)} (${sg(L1(b) - L1(a))})`); }
    log(`FARTCOIN сдвиг ${lag}, итог к DCA на дату (combo8 → W15): ` + out.join(' | ')); }
  // кто худшая монета экзамена и насколько близко вторая
  const ex = L.G.ex.map((X) => ({ nm: X.name, a: EW(X, polW), b: EW(X, W15) })).sort((p, q) => p.a - q.a);
  log('экзамен, 4 худшие монеты combo8 → W15: ' + ex.slice(0, 4).map((r) => `${r.nm} ${Math.round(r.a)} → ${Math.round(r.b)}`).join(', '));
  const w15min = Math.min(...ex.map((r) => r.b)), c8min = Math.min(...ex.map((r) => r.a)); log(`худшая монета экзамена: combo8 ${c8min.toFixed(1)}%, W15 ${w15min.toFixed(1)}%`);
}

if (part === 'pf') {
  const PF = require('./c9n_pf.js');
  const POL15 = { ...N.POLU, wick: { ...N.POLU.wick, lv: sc(1.5, N.POLU.wick.lv) } };
  const POLA = { ...N.POLU, wick: { ...N.POLU.wick, mult: (X, jj) => (X.ind.age[jj] > 365 ? 1.5 : 1) } };
  const t0 = Date.now();
  const b = PF.evalPort(PF.USER, null, { pol: N.POLU });
  const sb = PF.summ(b);
  for (const [nm, p] of [['W15', POL15], ['W15 возраст>365', POLA]]) {
    const x = PF.evalPort(PF.USER, null, { pol: p }), s = PF.summ(x);
    const d = x.full.map(([, v], k) => v - b.full[k][1]);
    log(`портфель пользователя (14 монет, старты раз в 30 дн, худший сдвиг 0/1) ${nm}: медиана ${sg(sb.med)} → ${sg(s.med)} (Δ ${sg(s.med - sb.med)}), p10 ${sg(sb.p10)} → ${sg(s.p10)} (Δ ${sg(s.p10 - sb.p10)}), ` +
      `h1 Δ ${sg(s.h1 - sb.h1)}, h2 Δ ${sg(s.h2 - sb.h2)}; стартов лучше/хуже ${d.filter((v) => v > 1e-9).length}/${d.filter((v) => v < -1e-9).length} из ${d.length} [${((Date.now() - t0) / 1000).toFixed(0)} с]`);
  }
  // случайные портфели по чистой выборке (30 шт., seed 9): Δ медианы стартов
  const RP = PF.randPorts(30, 9, true), dm = [], dp = [];
  for (const pt of RP) { const sb2 = PF.summ(PF.evalPort(pt, null, { pol: N.POLU, h1: false })), sx = PF.summ(PF.evalPort(pt, null, { pol: POL15, h1: false })); dm.push(sx.med - sb2.med); dp.push(sx.p10 - sb2.p10); }
  log(`30 случайных портфелей (чистые монеты) W15: Δ медианы ср ${sg(dm.reduce((a, v) => a + v, 0) / dm.length)}, лучше/хуже ${dm.filter((v) => v > 0).length}/${dm.filter((v) => v < 0).length}, худшие 10% ${sg(PF.q(dm, 0.1))}; Δ p10 ср ${sg(dp.reduce((a, v) => a + v, 0) / dp.length)} [${((Date.now() - t0) / 1000).toFixed(0)} с]`);
}
