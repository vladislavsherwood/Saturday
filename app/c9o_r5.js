/* c9o, круг 5: предсказывает ли подбор проверку? Все одиночные сдвиги на 1 шаг сетки (как в круге 1): J подбора (отбор h1), J23 (отбор до 2023) и прибавка
   на непросмотренных (экз + 50 сл, 100 новых, h2 81). Корреляция подбора с проверкой, «ноль» одиночного шага (p95), согласие знаков.
   Лог scratchpad/c9o/r5.txt, данные r5.json */
const fs = require('fs');
const Q = require('./c9o_lib.js');
Q.tee('r5');
const rows = []; const t0 = Date.now();
for (const p of Q.PARAMS) for (const d of [-1, 1]) {
  const i = p.i0 + d; if (i < 0 || i >= p.vals.length) continue;
  const P = Q.setp(Q.P0, p.path, p.vals[i]); const j = Q.JP(P), j23 = Q.JP23(P), h = Q.holdP(P);
  rows.push({ path: p.path, name: Q.pname(p.path), v0: p.vals[p.i0], v: p.vals[i], J: j.j, J23: j23.j, exrnd: h.exrnd, n100: h.n100.m, nu: h.n100.u, nd: h.n100.d, h2: h.h2.m, m81: h.m81.m, strict: h.strict.length, ok: h.ok, sc: h.exrnd + h.n100.m + h.h2.m });
}
const corr = (a, b) => { const n = a.length, ma = a.reduce((s, x) => s + x, 0) / n, mb = b.reduce((s, x) => s + x, 0) / n; let c = 0, va = 0, vb = 0; for (let k = 0; k < n; k++) { c += (a[k] - ma) * (b[k] - mb); va += (a[k] - ma) ** 2; vb += (b[k] - mb) ** 2; } return c / Math.sqrt(va * vb); };
const rk = (a) => { const o = a.map((x, i) => [x, i]).sort((x, y) => x[0] - y[0]); const r = new Array(a.length); o.forEach(([, i], k) => (r[i] = k)); return r; };
const sp = (a, b) => corr(rk(a), rk(b));
const act = rows.filter((r) => Math.abs(r.J) > 1e-6 || Math.abs(r.sc) > 1e-6);
console.log(`одиночных сдвигов: ${rows.length} (с любым эффектом ${act.length}), ${((Date.now() - t0) / 1000).toFixed(0)} с`);
for (const [nm, k] of [['J (отбор h1)', 'J'], ['J23 (отбор до 2023)', 'J23']]) for (const [hn, hk] of [['экз+50сл', 'exrnd'], ['100н', 'n100'], ['h2', 'h2'], ['сводная', 'sc']])
  console.log(`  корреляция ${nm} ↔ ${hn}: Пирсон ${corr(act.map((r) => r[k]), act.map((r) => r[hk])).toFixed(2)}, Спирмен ${sp(act.map((r) => r[k]), act.map((r) => r[hk])).toFixed(2)}`);
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const sc = rows.map((r) => r.sc);
console.log(`«ноль» одиночного шага, сводная прибавка на непросмотренных: p5 ${Q.sg(q(sc, 0.05))} мед ${Q.sg(q(sc, 0.5))} p95 ${Q.sg(q(sc, 0.95))} макс ${Q.sg(Math.max(...sc))}; ★ ${rows.filter((r) => r.ok).length}/${rows.length}`);
const tab = (f) => rows.filter(f).length;
console.log(`согласие знаков (J > 0,002): проверка > 0 — ${tab((r) => r.J > 0.002 && r.sc > 0)}, < 0 — ${tab((r) => r.J > 0.002 && r.sc < 0)}; (J < −0,002): проверка > 0 — ${tab((r) => r.J < -0.002 && r.sc > 0)}, < 0 — ${tab((r) => r.J < -0.002 && r.sc < 0)}`);
console.log(`согласие знаков (J23 > 0,002): проверка > 0 — ${tab((r) => r.J23 > 0.002 && r.sc > 0)}, < 0 — ${tab((r) => r.J23 > 0.002 && r.sc < 0)}; (J23 < −0,002): > 0 — ${tab((r) => r.J23 < -0.002 && r.sc > 0)}, < 0 — ${tab((r) => r.J23 < -0.002 && r.sc < 0)}`);
const p95 = q(sc, 0.95);
console.log('\nсдвиги: подбор J > 0 и J23 > 0 (оба подбора согласны), с проверкой:');
for (const r of rows.filter((r) => r.J > 0.002 && r.J23 > 0.002).sort((a, b) => b.J - a.J)) console.log(`  ${r.name} ${r.v0}→${r.v}: J ${Q.sg(r.J)} J23 ${Q.sg(r.J23)} | экз+50сл ${Q.sg(r.exrnd)} 100н ${Q.sg(r.n100)} ${r.nu}/${r.nd} h2 ${Q.sg(r.h2)} 81 ${Q.sg(r.m81)} | сводная ${Q.sg(r.sc)}${r.sc > p95 ? ' > p95' : ''}${r.strict ? ' ✗' : ' ✔'}${r.ok ? ' ★' : ''}`);
fs.writeFileSync(Q.LOG + 'r5.json', JSON.stringify(rows));
