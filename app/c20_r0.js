/* c20 круг 0: стенд. (1) c20_px / c20_port без новых полей = c11 (выгрузка c11 из отдельного процесса: node c20_r0.js dump);
   (2) bm с k = 1 = основа, поля с нейтральными значениями = основа; (3) ряды d BTC к 20/50/100/200-нед. средним — доля дней ниже порогов, сейчас; (4) резерв основы ниже средней. */
const fs = require('fs');
const OUT = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c20/r0_c11dump.json';
if (process.argv[2] === 'dump') {
  const B = require('./c11_lib.js'), CA = require('./c11_cands.js'); const G = B.P.load(); const o = {};
  for (const g of ['sel', 'ex', 'rnd', 'n100']) for (const X of G[g]) for (const lag of [0, 1]) o[g + X.name + lag] = B.P.edge(X, B.C.mini, lag, 'full', false, CA.ALL.F75p).e;
  const x = B.evalPort(B.PF.USER, null, { pol: CA.ALL.F75p }); o.pf = x.full.map(([, v]) => v);
  fs.writeFileSync(OUT, JSON.stringify(o)); console.log('dump', Object.keys(o).length); process.exit(0);
}
const B = require('./c20_lib.js'); B.tee('r0');
const { P, C, F75p, sg, T } = B; const G = P.load(); const D = JSON.parse(fs.readFileSync(OUT, 'utf8'));
const cmp = (pol) => { let mx = 0; for (const g of ['sel', 'ex', 'rnd', 'n100']) for (const X of G[g]) for (const lag of [0, 1]) mx = Math.max(mx, Math.abs(P.edge(X, C.mini, lag, 'full', false, pol).e - D[g + X.name + lag]));
  const x = B.evalPort(B.PF.USER, null, { pol }); let mp = 0; x.full.forEach(([, v], k) => { mp = Math.max(mp, Math.abs(v - D.pf[k])); }); return [mx, mp]; };
let [mx, mp] = cmp(F75p); console.log(`c20_px без полей к c11_px: макс |Δ| края ${mx.toExponential(2)}; c20_port к c11_port: ${mp.toExponential(2)}`);
[mx, mp] = cmp(B.bm({ x: 0.1, kU: 1, kR: 1, kW: 1 })); console.log(`bm k = 1: ${mx.toExponential(2)} / ${mp.toExponential(2)}`);
[mx, mp] = cmp({ ...F75p, c20_u: () => 1, c20_cap: () => Infinity, c20_base: (c) => c.a }); console.log(`нейтральные поля c20: ${mx.toExponential(2)} / ${mp.toExponential(2)}`);
[mx, mp] = cmp(B.bm({ x: 9, kU: 3, kR: 2, kW: 2, fB: 0.5 })); console.log(`условие не выполняется (x 900%): ${mx.toExponential(2)} / ${mp.toExponential(2)}`);
const s = B.PF.summ(B.pfBase()); console.log(`портфель основы: медиана ${s.med.toFixed(3)} p10 ${s.p10.toFixed(3)} h1 ${s.h1.toFixed(3)} h2 ${s.h2.toFixed(3)}`);
let t = Date.now(); B.scr('kU 1 (= основа)', B.bm({ x: 0.1, kU: 1 })); console.log('время', ((Date.now() - t) / 1000).toFixed(1), 'с');
// ряды
const ds = (t) => new Date(t * 864e5).toISOString().slice(0, 10);
for (const [w, ma] of [[140, 'sma'], [350, 'sma'], [700, 'sma'], [1400, 'sma'], [350, 'ema'], [350, 'wsma']]) {
  const d = B.bdev(w, ma); const days = []; for (let i = 0; i < d.length; i++) if (isFinite(d[i]) && B.T0 + i >= T('2018-01-01') && B.T0 + i <= T('2026-12-05')) days.push(d[i]);
  const fr = (f) => (100 * days.filter(f).length / days.length).toFixed(0) + '%';
  const last = []; for (let i = 0; i < d.length; i++) if (isFinite(d[i])) last.push([i, d[i]]);
  console.log(`${ma}${w / 7}нед (${days.length} дн 2018…): <0 ${fr((v) => v < 0)}, <−10% ${fr((v) => v < -0.1)}, <−20% ${fr((v) => v < -0.2)}, <−30% ${fr((v) => v < -0.3)}, <−40% ${fr((v) => v < -0.4)}, <−50% ${fr((v) => v < -0.5)} | последние: ` + last.slice(-4).map(([i, v]) => ds(B.T0 + i) + ' ' + (100 * v).toFixed(1) + '%').join(', '));
}
// периоды ниже 50-нед. SMA (2014…)
{ const d = B.bdev(350, 'sma'); const EP = []; let cur = null; for (let i = 0; i < d.length; i++) { const t = B.T0 + i; if (!(d[i] < 0)) continue; if (cur && t - cur.b <= 14) { cur.b = t; cur.min = Math.min(cur.min, d[i]); } else { cur = { a: t, b: t, min: d[i] }; EP.push(cur); } }
  console.log('BTC ниже SMA 50 нед. (эпизоды ≥ 20 дн): ' + EP.filter((e) => e.b - e.a >= 20).map((e) => `${ds(e.a)}…${ds(e.b)} мин ${(100 * e.min).toFixed(0)}%`).join('; ')); }
// резерв основы: доля резерва в стоимости монеты (сдвиг 0) в дни ниже / выше 50-нед. SMA, отбор + экзамен + 50 сл.
{ const bins = [[-9, -0.3], [-0.3, -0.2], [-0.2, -0.1], [-0.1, 0], [0, 9]]; const acc = bins.map(() => ({ n: 0, cs: 0, rs: 0, emp: 0 }));
  for (const g of ['sel', 'ex', 'rnd']) for (const X of G[g]) { const tr = []; P.edge(X, C.mini, 0, 'full', false, { ...F75p, trace: tr }); const d = B.dser(X);
    for (const [i, cash, units] of tr) { const j = i - 1; if (j < 0 || !isFinite(d[j])) continue; const k = bins.findIndex(([a, b]) => d[j] >= a && d[j] < b); const v = cash + units * X.c[i]; if (!(v > 0)) continue;
      const A = acc[k]; A.n++; A.cs += cash / v; A.rs += cash / (10 * (i + 1)); if (cash < 10 * 30) A.emp++; } }
  console.log('резерв основы (сдвиг 0, отбор+экз+50) по корзинам d BTC к SMA 50 нед.: ' + bins.map(([a, b], k) => { const A = acc[k]; return `[${(100 * a).toFixed(0)}…${(100 * b).toFixed(0)}%) дней ${A.n} резерв/стоимость ${(100 * A.cs / A.n).toFixed(0)}% резерв < 30 взносов ${(100 * A.emp / A.n).toFixed(0)}%`; }).join(' | ')); }
