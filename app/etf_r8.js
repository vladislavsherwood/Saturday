/* etf, круг 8: решающая проверка кандидата А (страх ×m при притоке ef_s10 > v, возраст > 540) против контроля «перемешанные во времени потоки».
   Критерий (записан до прогона, research/etf_journal.md): средний доход по плато 3 × 3 (v 0,4 / 0,76 / 1,0 × m 1,25 / 1,5 / 2) выше, чем у ≥ 18 из 20 ротаций ряда,
   и при s = 1, и при s = 2; плюс без каждого из найденных эпизодов срабатывания знак прибавки сохраняется. Лог scratchpad/etf/r8.txt */
const E = require('./etf_lib.js'), { C } = E;
E.tee('r8');
const A = (v, m) => E.famM(['fear'], (I, j) => I.ef_s10[j] > v && I.age[j] > 540, m);
const GRID = []; for (const v of [0.4, 0.76, 1.0]) for (const m of [1.25, 1.5, 2]) GRID.push([v, m]);
const plat = () => { let d = 0, n = 0, ok = 0; for (const [v, m] of GRID) { const r = E.run('', E.pol(A(v, m)), { quiet: true }); d += r.dseg.all; n += r.n100.m; ok += r.w ? 0 : 1; } return { d: d / GRID.length, n: n / GRID.length, ok }; };
const rot = (k) => 43 + Math.round((k * 171) / 19);
for (const s of [1, 2]) {
  E.setFlows({ s, rot: 0 }); const r0 = plat();
  const rs = []; for (let k = 0; k < 20; k++) { E.setFlows({ s, rot: rot(k) }); rs.push({ rot: rot(k), ...plat() }); }
  const ds = rs.map((x) => x.d).sort((a, b) => a - b);
  console.log(`s = ${s}: реальный — средний доход плато ${C.sg(r0.d)}, 100н ${C.sg(r0.n)}, строгая ✔ ${r0.ok}/9`);
  console.log('   ротации: ' + rs.map((x) => `${x.rot}:${C.sg(x.d)}(${x.ok}/9)`).join(' '));
  console.log(`   ротации: мед ${C.sg(ds[10])}, 90-й ${C.sg(ds[17])}, макс ${C.sg(ds[19])}; реальный выше ${rs.filter((x) => x.d < r0.d).length}/20; 100н реальный выше ${rs.filter((x) => x.n < r0.n).length}/20; ✔ строгая в ≥ 7/9 клеток у ${rs.filter((x) => x.ok >= 7).length}/20 ротаций`);
}
E.setFlows({ s: 1, rot: 0 });
console.log('без каждого найденного эпизода срабатывания (А: v 0,76, m 1,5)');
const r = E.V('А', A(0.76, 1.5));
const W = { '2024-07': ['2024-06-15', '2024-08-15'], '2025-02/03': ['2025-01-15', '2025-03-31'], '2025-05/06': ['2025-04-20', '2025-06-30'], '2025-09/10': ['2025-08-20', '2025-10-31'], '2026-05': ['2026-04-15', '2026-06-15'] };
for (const [nm, [a, b]] of Object.entries(W)) { C.setWindow(a, b); E.V(`без ${nm}`, A(0.76, 1.5)); }
C.setWindow('1900-01-01', '1900-01-02');
for (const [nm, [a, b]] of Object.entries(W)) { const ta = C.T(a), tb = C.T(b); E.V(`только ${nm}`, E.famM(['fear'], (I, j) => I.ef_s10[j] > 0.76 && I.age[j] > 540 && I.t[j] >= ta && I.t[j] <= tb, 1.5)); }
