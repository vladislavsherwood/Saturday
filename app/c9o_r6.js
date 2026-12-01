/* c9o, круг 6: спуск с двумя окнами подбора — шаг принимается, только если растут ОБА: J (отбор, первая половина) и J23 (отбор, история до 2023),
   с плато по обоим, штрафом λ = 0,01 за шаг (по сумме J + J23) и без потерь у крупных/альтов. Затем непросмотренные + «ноль» (60 случайных того же масштаба).
   Лог scratchpad/c9o/r6.txt, данные r6.json */
const fs = require('fs');
const Q = require('./c9o_lib.js');
Q.tee('r6');
const lam = +(process.argv[2] || 0.01);
const ev = (P) => { const a = Q.JP(P), b = Q.JP23(P); return { j: a.j, j23: b.j, big: a.big, alt: a.alt, big23: b.big, alt23: b.alt, u: a.u, d: a.d, u23: b.u, d23: b.d }; };
let P = Q.deep(Q.P0), cur = ev(P), n = 0; const log = [];
for (let pass = 0; pass < 4; pass++) {
  let moved = 0;
  for (const p of Q.PARAMS) {
    const v0 = Q.getp(P, p.path), i0 = p.vals.indexOf(v0);
    const js = p.vals.map((v, i) => (i === i0 ? cur : (n++, ev(Q.setp(P, p.path, v)))));
    const pen = (i) => lam * Q.dist(Q.setp(P, p.path, p.vals[i]));
    let best = i0, bs = cur.j + cur.j23 - 2 * pen(i0);
    for (let i = 0; i < p.vals.length; i++) {
      if (i === i0) continue; const x = js[i], sc = x.j + x.j23 - 2 * pen(i); if (sc <= bs + 1e-9) continue;
      if (!(x.j > cur.j + 1e-4 && x.j23 > cur.j23 + 1e-4)) continue;
      const nb = [i - 1, i + 1].filter((k) => k >= 0 && k < p.vals.length && k !== i0);
      if (!nb.every((k) => js[k].j > cur.j && js[k].j23 > cur.j23)) continue;
      if (!(x.big >= cur.big - 0.002 && x.alt >= cur.alt - 0.002 && x.big23 >= cur.big23 - 0.002 && x.alt23 >= cur.alt23 - 0.002)) continue;
      best = i; bs = sc;
    }
    if (best !== i0) { P = Q.setp(P, p.path, p.vals[best]); const x = js[best]; log.push(`проход ${pass + 1}: ${Q.pname(p.path)} ${v0} → ${p.vals[best]}: J ${Q.sg(cur.j)} → ${Q.sg(x.j)} (${x.u}/${x.d}), J23 ${Q.sg(cur.j23)} → ${Q.sg(x.j23)} (${x.u23}/${x.d23})`); cur = x; moved++; }
  }
  if (!moved) break;
}
const np = Q.PARAMS.filter((p) => Q.getp(P, p.path) !== Q.getp(Q.P0, p.path)).length, steps = Q.dist(P);
console.log(`λ ${lam}: конфигураций ${n}; изменено ${np} пар., ${steps} шагов; J ${Q.sg(cur.j)}, J23 ${Q.sg(cur.j23)}`); log.forEach((l) => console.log('  ' + l));
const h = Q.holdP(P), score = (h) => h.exrnd + h.n100.m + h.h2.m;
console.log(`непросмотренные: ${h.s} | сводная ${Q.sg(score(h))}`);
let seed = 777; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
function randomLike(np, steps) { for (;;) { const ps = [...Q.PARAMS].sort(() => rnd() - 0.5).slice(0, np); let R = Q.deep(Q.P0), ok = true; const st = ps.map(() => 1); for (let k = np; k < steps; k++) st[Math.floor(rnd() * np)]++;
  ps.forEach((p, q) => { const dir = rnd() < 0.5 ? -1 : 1; let i = p.i0 + dir * st[q]; if (i < 0 || i >= p.vals.length) i = p.i0 - dir * st[q]; if (i < 0 || i >= p.vals.length) { ok = false; return; } R = Q.setp(R, p.path, p.vals[i]); }); if (ok && Q.dist(R) === steps) return R; } }
const arr = []; if (np) for (let k = 0; k < 60; k++) { const R = randomLike(np, steps), hr = Q.holdP(R); arr.push(score(hr)); }
if (arr.length) { const s = [...arr].sort((a, b) => a - b); console.log(`«ноль» (60 случайных ${np} пар. / ${steps} шагов): сводная мед ${Q.sg(s[30])} p95 ${Q.sg(s[56])} макс ${Q.sg(s[59])}; кандидат выше ${arr.filter((x) => x < score(h)).length}/60`); }
fs.writeFileSync(Q.LOG + `r6_${lam}.json`, JSON.stringify({ P, log, h: { s: h.s, score: score(h), ok: h.ok }, null: arr }));
