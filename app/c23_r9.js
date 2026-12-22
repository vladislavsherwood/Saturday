/* c23 круг 9: взносы своих денег: правило C (c18: BTC > 50% ниже максимума и резерв < 5%) + «запах дна» (счёт круга 5).
   Отклик линеен по деньгам → график взносов = сумма откликов разовых взносов (сетка 3 дня). Итог = всё богатство (вложенное + ждущее под 4% годовых) / D к сроку t0 + 1/2 года; t0 — день, когда C разрешило. */
require('./c22_data.js'); const fs = require('fs'); const L = require('./c18_lib.js'); const J = require('./c23_ind.js').J;
const LG = '/tmp/claude-0/s/340590105700/scratchpad/c23/r9.txt'; fs.writeFileSync(LG, ''); const lg = console.log; console.log = (...a) => { lg(...a); fs.appendFileSync(LG, a.join(' ') + '\n'); };
const { T, day, SETS, TEND, BTC, WK, qq, btcDD, reserve } = L; const score = (t) => { const v = J.S[Math.round(t - 1) - J.t[0]]; return v == null ? NaN : v; };
console.log('конец ряда', day(TEND)); const SG = 3, bp = new Map(); BTC.t.forEach((t, i) => bp.set(t, BTC.c[i]));
// графики: t0 → [[день, доля]]
const uni = (a, N, f = 1) => { const n = Math.max(1, Math.round(N / SG)); return Array.from({ length: n }, (_, k) => [a + k * SG, f / n]); };
const wait = (t0, th, mx) => { for (let t = t0; t <= t0 + mx; t += SG) if (score(t) >= th) return t; return t0 + mx; };
const MIX = {
  'C: сразу всё': (t) => [[t, 1]], 'C: 60 дн': (t) => uni(t, 60), 'C: 120 дн': (t) => uni(t, 120), 'C: 12 мес': (t) => uni(t, 365),
  'ждать запах ≥0,55 (≤120 дн) → 60 дн': (t) => uni(wait(t, 0.55, 120), 60), 'ждать запах ≥0,55 (≤240 дн) → 60 дн': (t) => uni(wait(t, 0.55, 240), 60), 'ждать запах ≥0,45 (≤240 дн) → 60 дн': (t) => uni(wait(t, 0.45, 240), 60),
  '1/3 за 60 дн, 2/3 на запахе (≤240 дн) за 60': (t) => [...uni(t, 60, 1 / 3), ...uni(wait(t, 0.55, 240), 60, 2 / 3)], '1/2 за 60 дн, 1/2 на запахе (≤240 дн) за 60': (t) => [...uni(t, 60, 1 / 2), ...uni(wait(t, 0.55, 240), 60, 1 / 2)],
  '12 мес, на запахе остаток за 60 дн': (t) => { const w = wait(t, 0.55, 365), a = uni(t, 365), b = a.filter(([s]) => s < w), left = 1 - b.reduce((x, y) => x + y[1], 0); return [...b, ...(left > 1e-9 ? uni(w, 60, left) : [])]; },
  'плацебо: ждать 60 дн → 60 дн': (t) => uni(t + 60, 60), 'плацебо: ждать 120 дн → 60 дн': (t) => uni(t + 120, 60), 'плацебо: ждать 240 дн → 60 дн': (t) => uni(t + 240, 60) };
function wealth(M, fl, tEnd, btc) { let W = 0; for (const [s, f] of fl) { if (s >= tEnd) { W += f * Math.pow(1.04, (tEnd - fl[0][0]) / 365); continue; } const g = Math.pow(1.04, (s - fl.t0) / 365); if (btc) { W += f * g * (bp.get(tEnd) / bp.get(s)) * 0.999; continue; }
  const e = M.get(s); if (!e) return NaN; const k = (tEnd - s) / WK, a = Math.floor(k), b = Math.min(a + 1, e.path.length - 1), va = e.path[a], vb = e.okW[b] ? e.path[b] : e.path[a]; W += f * g * (va + (vb - va) * (k - a)); } return W; }
const off = ((x) => ((x % SG) + SG) % SG);
for (const set of ['user', 'ex', 'rnd', 'n100']) { const M = L.allEv(set, 'res'); const ts = [...M.keys()].sort((a, b) => a - b); const C = ts.filter((t) => btcDD(t) > 50 && reserve(SETS[set], t).share < 0.05); const E = L.episodes(C, 60);
  console.log(`\n== ${set}: дней C ${C.length}, эпизоды ${E.map((e) => day(e[0])).join(', ')}`);
  for (const H of [365, 730]) { const base = {}; for (const nm in MIX) { const v = C.filter((t) => t + H <= TEND).map((t) => { const f = MIX[nm](t); f.t0 = t; return wealth(M, f, t + H); }), vb = C.filter((t) => t + H <= TEND).map((t) => { const f = MIX[nm](t); f.t0 = t; return wealth(M, f, t + H, true); }); base[nm] = v;
      const b0 = base['C: 60 дн'] || v; const f1 = E.map((e) => e[0]).filter((t) => t + H <= TEND).map((t) => { const f = MIX[nm](t); f.t0 = t; return wealth(M, f, t + H); });
      console.log(`${H === 365 ? '1 г' : '2 г'} ${nm.padEnd(46)} ×мед ${qq(v, 0.5).toFixed(2)} p10 ${qq(v, 0.1).toFixed(2)} худш ${Math.min(...v).toFixed(2)} | лучше «C 60 дн» ${b0 === v ? '—' : (100 * v.filter((x, k) => x > b0[k]).length / v.length).toFixed(0) + '%'} | просто BTC ×${qq(vb, 0.5).toFixed(2)} p10 ${qq(vb, 0.1).toFixed(2)} худш ${Math.min(...vb).toFixed(2)} | 1-й день эпизодов: ${f1.map((x) => x.toFixed(2)).join(' ')}`); } }
  if (set === 'user') for (const e of E) console.log(`  эпизод ${day(e[0])}: счёт в первый день ${score(e[0]).toFixed(2)}, запах ≥0,55 → ${day(wait(e[0], 0.55, 240))} (${wait(e[0], 0.55, 240) - e[0]} дн), BTC ${bp.get(e[0]).toFixed(0)} → ${(bp.get(wait(e[0], 0.55, 240)) || NaN).toFixed(0)}`);
}
