/* c9o, круг 1: одномерный обзор — каждый параметр по своей сетке, остальные как в combo8; только подбор (отбор, первая половина истории).
   Лог scratchpad/c9o/r1.txt, данные r1.json */
const fs = require('fs');
const Q = require('./c9o_lib.js');
Q.tee('r1');
const t0 = Date.now(); const out = []; let n = 0;
for (const p of Q.PARAMS) {
  const row = { path: p.path, name: Q.pname(p.path), vals: p.vals, i0: p.i0, j: [], seg: [] };
  for (let i = 0; i < p.vals.length; i++) {
    if (i === p.i0) { row.j.push(0); row.seg.push([0, 0, 0, 0, 0]); continue; }
    const r = Q.JP(Q.setp(Q.P0, p.path, p.vals[i])); n++;
    row.j.push(r.j); row.seg.push([r.big, r.alt, r.meme, r.u, r.d]);
  }
  out.push(row);
  const best = row.j.reduce((b, v, i) => (v > row.j[b] ? i : b), p.i0);
  console.log(`${row.name.padEnd(42)} ${p.vals.map((v, i) => `${v}:${i === p.i0 ? '[0]' : Q.sg(row.j[i])}`).join(' ')}` + (best !== p.i0 ? `  → лучшее ${p.vals[best]} (к ${Q.sg(row.seg[best][0])} а ${Q.sg(row.seg[best][1])} м ${Q.sg(row.seg[best][2])}; ${row.seg[best][3]}/${row.seg[best][4]})` : ''));
}
console.log(`конфигураций: ${n}, ${((Date.now() - t0) / 1000).toFixed(0)} с`);
// распределение одиночных сдвигов на 1 шаг
const one = out.flatMap((r) => [r.i0 - 1, r.i0 + 1].filter((i) => i >= 0 && i < r.vals.length).map((i) => r.j[i])).sort((a, b) => a - b);
const q = (p) => one[Math.min(one.length - 1, Math.floor(p * one.length))];
console.log(`сдвиги на 1 шаг (${one.length}): мин ${Q.sg(one[0])} p5 ${Q.sg(q(0.05))} мед ${Q.sg(q(0.5))} p95 ${Q.sg(q(0.95))} макс ${Q.sg(one[one.length - 1])}; > 0: ${one.filter((x) => x > 1e-9).length}, = 0: ${one.filter((x) => Math.abs(x) <= 1e-9).length}`);
fs.writeFileSync(Q.LOG + 'r1.json', JSON.stringify(out));
