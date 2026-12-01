/* etf, круг 4б: контроль ротаций для соседей кандидата А (ef_s10 > 0,4 ×1,5; ef_s10 > 1 ×1,5; ef_z10 > 0 ×1,5; А ×2; А при s = 2) — 20 ротаций каждому. Лог scratchpad/etf/r4b.txt */
const E = require('./etf_lib.js'), { C } = E;
E.tee('r4b');
const A = (k = 'ef_s10', v = 0.76, m = 1.5, age = 540) => E.famM(['fear'], (I, j) => I[k][j] > v && I.age[j] > age, m);
const rot = (k) => 43 + Math.round((k * 171) / 19);
for (const [nm, ex, s] of [['ef_s10 > 0,4 ×1,5', A('ef_s10', 0.4), 1], ['ef_s10 > 1 ×1,5', A('ef_s10', 1), 1], ['ef_z10 > 0 ×1,5', A('ef_z10', 0), 1], ['А ×2', A('ef_s10', 0.76, 2), 1], ['А, s = 2', A(), 2]]) {
  E.setFlows({ s, rot: 0 }); const r0 = E.run(nm, E.pol(ex), { quiet: true });
  const rs = []; for (let k = 0; k < 20; k++) { E.setFlows({ s, rot: rot(k) }); const r = E.run('', E.pol(ex), { quiet: true }); rs.push({ d: r.dseg.all, n: r.n100.m, ok: !r.w, st: r.ok }); }
  const ds = rs.map((x) => x.d).sort((a, b) => a - b);
  console.log(`${nm.padEnd(20)} реальный ${C.sg(r0.dseg.all)} ${r0.w ? '✗' : '✔'} 100н ${C.sg(r0.n100.m)} | ротации: мед ${C.sg(ds[10])}, 90-й ${C.sg(ds[17])}, макс ${C.sg(ds[19])}; реальный выше ${rs.filter((x) => x.d < r0.dseg.all).length}/20; строгая ✔ ${rs.filter((x) => x.ok).length}/20, ★ ${rs.filter((x) => x.st).length}/20; 100н выше ${rs.filter((x) => x.n < r0.n100.m).length}/20`);
}
E.setFlows({ s: 1, rot: 0 });
