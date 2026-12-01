/* c9o, круг 10: «ноль» для кандидата-упрощения — 100 случайных конфигураций того же масштаба (2 параметра, 4 шага сетки), прибавка на непросмотренных и доля ★.
   Лог scratchpad/c9o/r10n.txt */
const Q = require('./c9o_lib.js');
Q.tee('r10n');
let seed = 9001; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
function randomLike(np, steps) { for (;;) { const ps = [...Q.PARAMS].sort(() => rnd() - 0.5).slice(0, np); let R = Q.deep(Q.P0), ok = true; const st = ps.map(() => 1); for (let k = np; k < steps; k++) st[Math.floor(rnd() * np)]++;
  ps.forEach((p, q) => { const dir = rnd() < 0.5 ? -1 : 1; let i = p.i0 + dir * st[q]; if (i < 0 || i >= p.vals.length) i = p.i0 - dir * st[q]; if (i < 0 || i >= p.vals.length) { ok = false; return; } R = Q.setp(R, p.path, p.vals[i]); }); if (ok && Q.dist(R) === steps) return R; } }
const score = (h) => h.exrnd + h.n100.m + h.h2.m; const arr = [];
for (let k = 0; k < 100; k++) { const h = Q.holdP(randomLike(2, 4)); arr.push({ sc: score(h), ok: h.ok, strict: !h.strict.length, n: h.n100.m > 0 && h.n100.u > h.n100.d }); }
const s = arr.map((x) => x.sc).sort((a, b) => a - b);
console.log(`«ноль» (100 случайных: 2 параметра, 4 шага): сводная p5 ${Q.sg(s[5])} мед ${Q.sg(s[50])} p95 ${Q.sg(s[95])} макс ${Q.sg(s[99])}; ★ ${arr.filter((x) => x.ok).length}/100; строгая ✔ ${arr.filter((x) => x.strict).length}/100; 100н > 0 и лучше > хуже ${arr.filter((x) => x.n).length}/100`);
