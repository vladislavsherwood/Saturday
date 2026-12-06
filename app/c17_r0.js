/* c17 круг 0: стенд. (1) c17_px / c17_port без pol.sf = c11 (сравнение с выгрузкой c11 из отдельного процесса: node c17_r0.js dump);
   (2) dm с k = 1 = основа; (3) уровни основы; (4) ряд d30 BTC — где он сейчас и как часто ниже порогов. */
const fs = require('fs');
const OUT = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c17/r0_c11dump.json';
if (process.argv[2] === 'dump') {
  const B = require('./c11_lib.js'), CA = require('./c11_cands.js'); const G = B.P.load(); const o = {};
  for (const g of ['sel', 'ex', 'rnd', 'n100']) for (const X of G[g]) for (const lag of [0, 1]) o[g + X.name + lag] = B.P.edge(X, B.C.mini, lag, 'full', false, CA.ALL.F75p).e;
  const x = B.evalPort(B.PF.USER, null, { pol: CA.ALL.F75p }); o.pf = x.full.map(([, v]) => v);
  fs.writeFileSync(OUT, JSON.stringify(o)); console.log('dump', Object.keys(o).length); process.exit(0);
}
const B = require('./c17_lib.js'); B.tee('r0');
const { P, C, F75p, sg } = B; const G = P.load(); const D = JSON.parse(fs.readFileSync(OUT, 'utf8'));
let mx = 0; for (const g of ['sel', 'ex', 'rnd', 'n100']) for (const X of G[g]) for (const lag of [0, 1]) mx = Math.max(mx, Math.abs(P.edge(X, C.mini, lag, 'full', false, F75p).e - D[g + X.name + lag]));
const x = B.evalPort(B.PF.USER, null, { pol: F75p }); let mp = 0; x.full.forEach(([, v], k) => { mp = Math.max(mp, Math.abs(v - D.pf[k])); });
console.log(`c17_px без sf к c11_px: макс |Δ| края ${mx.toExponential(2)}; c17_port к c11_port: ${mp.toExponential(2)}`);
const s = B.PF.summ(x); console.log(`портфель F75p: медиана ${s.med.toFixed(3)} p10 ${s.p10.toFixed(3)} h1 ${s.h1.toFixed(3)} h2 ${s.h2.toFixed(3)}`);
let t = Date.now(); const r1 = B.scr('dm k=1 (= основа)', B.dm({ lo: 0.1, kLo: 1 })); console.log('время', ((Date.now() - t) / 1000).toFixed(1), 'с');
t = Date.now(); B.scr('sf th 0 (= основа)', { ...F75p, sf: { th: 0 } }); console.log('время', ((Date.now() - t) / 1000).toFixed(1), 'с');
// d30 BTC: распределение
const d = B.bdev(30, 'sma'), T0 = B.N.K.T0; const days = []; for (let i = 0; i < d.length; i++) if (isFinite(d[i]) && T0 + i >= B.T('2018-01-01') && T0 + i <= B.T('2026-11-12')) days.push(d[i]);
const fr = (f) => (100 * days.filter(f).length / days.length).toFixed(1) + '%';
console.log(`d30 BTC 2018-01…2026-11 (${days.length} дн): < −5% ${fr((v) => v < -0.05)}, < −10% ${fr((v) => v < -0.1)}, < −15% ${fr((v) => v < -0.15)}, < −20% ${fr((v) => v < -0.2)}, < −25% ${fr((v) => v < -0.25)}; > +10% ${fr((v) => v > 0.1)}, > +20% ${fr((v) => v > 0.2)}`);
const last = []; for (let i = 0; i < d.length; i++) if (isFinite(d[i])) last.push([i, d[i]]); console.log('последние дни d30 BTC:', last.slice(-8).map(([i, v]) => new Date((T0 + i) * 864e5).toISOString().slice(0, 10) + ' ' + (100 * v).toFixed(1) + '%').join(', '));
