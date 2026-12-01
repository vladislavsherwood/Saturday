/* etf, круг 1: диагностика — разделяют ли потоки ETF хорошие и плохие сделки семей основы (c8-best) в эпоху ETF (2024-01-20 …).
   Сделки основы (81 монета отбор + экзамен + 50 случ., сдвиг 0), лог-рост монеты через 30 / 90 дн после сделки по третям признака.
   Наводка (заранее): |T3 − T1| ≥ 0,10 на 90 дн, один знак в обеих половинах эпохи ETF (до/после 2025-06-01), ≥ 6 разных месяцев в каждой крайней трети. Лог scratchpad/etf/r1.txt */
const E = require('./etf_lib.js'), { C, L, P } = E;
E.tee('r1');
const T1 = C.T('2024-01-20'), TH = C.T('2025-06-01');
const TR = [];
const spy = (ctx, f, a) => { if (ctx.i - 1 - ctx.j === 0 && ctx.X.ind.t[ctx.j] >= T1 && (a < 0 || a > 1)) TR.push({ X: ctx.X, i: ctx.i, j: ctx.j, f, a }); return a; };
const p = E.pol(spy);
for (const g of ['sel', 'ex', 'rnd']) for (const X of L.G[g]) P.edge(X, C.mini, 0, 'full', false, p);
const fam = {}; for (const t of TR) fam[t.f] = (fam[t.f] || 0) + 1;
console.log('сделок основы в эпоху ETF (81 монета, сдвиг 0):', TR.length, JSON.stringify(fam));
const FE = ['ef_s5', 'ef_s10', 'ef_s20', 'ef_p10', 'ef_p20', 'ef_z5', 'ef_z10', 'ef_run', 'ef_ib10', 'ef_gb10', 'ef_ex10', 'ef_s60m'];
const fwd = (t, H) => (t.i + H < t.X.n ? Math.log(t.X.c[t.i + H] / t.X.c[t.i]) : NaN);
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const out = [];
for (const f of Object.keys(fam)) {
  const tt = TR.filter((t) => t.f === f); if (tt.length < 60) continue;
  for (const k of FE) {
    const v = tt.map((t) => ({ v: t.X.ind[k][t.j], r30: fwd(t, 30), r90: fwd(t, 90), t: t.X.ind.t[t.j] })).filter((x) => isFinite(x.v) && isFinite(x.r90));
    if (v.length < 60) continue;
    const s = v.map((x) => x.v).sort((a, b) => a - b), q1 = s[Math.floor(s.length / 3)], q2 = s[Math.floor((2 * s.length) / 3)];
    const lo = v.filter((x) => x.v <= q1), mid = v.filter((x) => x.v > q1 && x.v <= q2), hi = v.filter((x) => x.v > q2);
    if (!lo.length || !hi.length) continue;
    const d = (A, B, key) => mean(B.map((x) => x[key])) - mean(A.map((x) => x[key]));
    const half = (h) => { const A = lo.filter((x) => (h ? x.t >= TH : x.t < TH)), B = hi.filter((x) => (h ? x.t >= TH : x.t < TH)); return A.length > 10 && B.length > 10 ? d(A, B, 'r90') : NaN; };
    const mon = (A) => new Set(A.map((x) => L.day(x.t).slice(0, 7))).size;
    const D = d(lo, hi, 'r90'), h1 = half(0), h2 = half(1);
    const ok = Math.abs(D) >= 0.1 && Math.sign(h1) === Math.sign(D) && Math.sign(h2) === Math.sign(D) && mon(lo) >= 6 && mon(hi) >= 6;
    out.push({ ok, s: `${f.padEnd(5)} × ${k.padEnd(7)} n ${String(v.length).padStart(5)} | трети ≤ ${q1.toFixed(2)} / ≤ ${q2.toFixed(2)} | 30 дн ${[lo, mid, hi].map((A) => C.sg(mean(A.map((x) => x.r30)))).join(' / ')} | 90 дн ${[lo, mid, hi].map((A) => C.sg(mean(A.map((x) => x.r90)))).join(' / ')} | T3−T1 ${C.sg(D)} (до/после 2025-06: ${C.sg(h1)} / ${C.sg(h2)}) | мес ${mon(lo)}/${mon(hi)}${ok ? ' ← наводка' : ''}` });
  }
}
out.forEach((o) => console.log(o.s));
console.log(`\nпар: ${out.length}, наводок: ${out.filter((o) => o.ok).length}`);
out.filter((o) => o.ok).forEach((o) => console.log(o.s));
// рынок: BTC через 30/90 дн по третям ef_s10 (все дни эпохи)
const B = C.BY.BTC, xs = []; for (let j = 0; j < B.n - 90; j++) if (B.ind.t[j] >= T1 && isFinite(B.ind.ef_s10[j])) xs.push({ v: B.ind.ef_s10[j], z: B.ind.ef_z10[j], r30: Math.log(B.c[j + 31] / B.c[j + 1]), r90: Math.log(B.c[j + 91] / B.c[j + 1]) });
for (const k of ['v', 'z']) { const s = xs.map((x) => x[k]).sort((a, b) => a - b), q1 = s[Math.floor(s.length / 3)], q2 = s[Math.floor((2 * s.length) / 3)];
  const g = [xs.filter((x) => x[k] <= q1), xs.filter((x) => x[k] > q1 && x[k] <= q2), xs.filter((x) => x[k] > q2)];
  console.log(`BTC (все дни, вход на следующий день) по третям ${k === 'v' ? 'ef_s10' : 'ef_z10'}: 30 дн ${g.map((A) => C.sg(mean(A.map((x) => x.r30)))).join(' / ')}, 90 дн ${g.map((A) => C.sg(mean(A.map((x) => x.r90)))).join(' / ')}`); }
