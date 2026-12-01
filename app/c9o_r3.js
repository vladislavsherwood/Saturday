/* c9o, круг 3: координатный спуск по сетке PARAMS с регуляризацией к combo8 — только подбор (отбор, первая половина истории).
   Оценка шага: J − λ × (шагов сетки от combo8). Принимается значение, если (1) цена с штрафом лучше текущей, (2) плато: соседи по сетке тоже лучше текущего J,
   (3) прибавка у крупных и альтов отбора ≥ −0,002 (мемов в отборе 2). Проходы до неподвижной точки (≤ 4). λ = 0,005 / 0,01 (основной) / 0,02.
   Лог scratchpad/c9o/r3.txt, данные r3.json (кандидаты) */
const fs = require('fs');
const Q = require('./c9o_lib.js');
Q.tee('r3');
const res = {};
let total = 0;
for (const lam of [0.01, 0.005, 0.02]) {
  let P = Q.deep(Q.P0), cur = Q.JP(P), n = 0; const log = [];
  for (let pass = 0; pass < 4; pass++) {
    let moved = 0;
    for (const p of Q.PARAMS) {
      const v0 = Q.getp(P, p.path), i0 = p.vals.indexOf(v0);
      const js = p.vals.map((v, i) => (i === i0 ? cur : (n++, Q.JP(Q.setp(P, p.path, v)))));
      const pen = (i) => lam * Q.dist(Q.setp(P, p.path, p.vals[i]));
      let best = i0, bs = cur.j - pen(i0);
      for (let i = 0; i < p.vals.length; i++) {
        if (i === i0) continue; const sc = js[i].j - pen(i); if (sc <= bs + 1e-9) continue;
        const nb = [i - 1, i + 1].filter((k) => k >= 0 && k < p.vals.length && k !== i);
        const plateau = nb.every((k) => k === i0 || js[k].j > cur.j);
        const segok = js[i].big >= -0.002 + (cur.big || 0) && js[i].alt >= -0.002 + (cur.alt || 0);
        if (!plateau || !segok) continue; best = i; bs = sc;
      }
      if (best !== i0) { P = Q.setp(P, p.path, p.vals[best]); log.push(`проход ${pass + 1}: ${Q.pname(p.path)} ${v0} → ${p.vals[best]}: J ${Q.sg(cur.j)} → ${Q.sg(js[best].j)} (к ${Q.sg(js[best].big)} а ${Q.sg(js[best].alt)} м ${Q.sg(js[best].meme)}; ${js[best].u}/${js[best].d})`); cur = js[best]; moved++; }
    }
    if (!moved) break;
  }
  total += n;
  console.log(`\nλ = ${lam}: конфигураций ${n}; изменено параметров ${Q.PARAMS.filter((p) => Q.getp(P, p.path) !== Q.getp(Q.P0, p.path)).length}, шагов ${Q.dist(P)}; J ${Q.sg(cur.j)} ${cur.u}/${cur.d} (к ${Q.sg(cur.big)} а ${Q.sg(cur.alt)} м ${Q.sg(cur.meme)})`);
  log.forEach((l) => console.log('  ' + l));
  res[lam] = { P, J: cur.j, log };
}
console.log(`\nвсего конфигураций круга: ${total}`);
fs.writeFileSync(Q.LOG + 'r3.json', JSON.stringify(res));
