/* c9o, круг 9: спуск «без пострадавших» — шаг принимается, только если растут J (отбор h1) и J23 (отбор до 2023), ни одна монета подбора не теряет больше 0,01 лога
   (в обоих окнах), плато по обоим, λ = 0,01. Это запрет на «риск ради медианы» (круги 3, 6: медианы растут, хвосты — 100 новых, строгая — проваливаются).
   Затем кандидат = combo8 + упрощения (hv2 > 110 → ×2, К-D ×2) + найденное, проверка на непросмотренных и «ноль» того же масштаба. Лог scratchpad/c9o/r9.txt */
const fs = require('fs');
const Q = require('./c9o_lib.js');
Q.tee('r9');
const xs23 = Q.selCut(); const B23 = xs23.map((X) => Q.E(X, Q.S8, 'full', Q.polW)), B1 = Q.base().tune;
const ev = (P) => { const S = Q.miniOf(P), p = Q.polOf(P); const a = Q.G.sel.map((X, i) => Q.L1(Q.E(X, S, 'h1', p)) - Q.L1(B1[i])), b = xs23.map((X, i) => Q.L1(Q.E(X, S, 'full', p)) - Q.L1(B23[i]));
  const m = (v) => v.reduce((s, x) => s + x, 0) / v.length; return { j: m(a), j23: m(b), mn: Math.min(...a), mn23: Math.min(...b), u: a.filter((x) => x > 0.005).length, d: a.filter((x) => x < -0.005).length }; };
const SIMP = (P) => { const R = Q.deep(P); R.hv.m1 = 2; R.kd.m = 2; return R; };
const lam = 0.01; let P = SIMP(Q.P0), cur = ev(P), n = 0; const log = [];
const P0s = SIMP(Q.P0); const distS = (R) => Q.PARAMS.reduce((s, p) => { const i = p.vals.indexOf(Q.getp(R, p.path)), i0 = p.vals.indexOf(Q.getp(P0s, p.path)); return s + Math.abs(i - i0); }, 0);
for (let pass = 0; pass < 4; pass++) {
  let moved = 0;
  for (const p of Q.PARAMS) {
    if (p.path === 'hv.m1' || p.path === 'kd.m') continue;
    const v0 = Q.getp(P, p.path), i0 = p.vals.indexOf(v0);
    const js = p.vals.map((v, i) => (i === i0 ? cur : (n++, ev(Q.setp(P, p.path, v)))));
    let best = i0, bs = cur.j + cur.j23 - 2 * lam * distS(P);
    for (let i = 0; i < p.vals.length; i++) {
      if (i === i0) continue; const x = js[i], sc = x.j + x.j23 - 2 * lam * distS(Q.setp(P, p.path, p.vals[i])); if (sc <= bs + 1e-9) continue;
      if (!(x.j > cur.j + 1e-4 && x.j23 > cur.j23 + 1e-4)) continue;
      if (!(x.mn >= Math.min(cur.mn, 0) - 0.01 && x.mn23 >= Math.min(cur.mn23, 0) - 0.01)) continue;
      const nb = [i - 1, i + 1].filter((k) => k >= 0 && k < p.vals.length && k !== i0);
      if (!nb.every((k) => js[k].j > cur.j && js[k].j23 > cur.j23)) continue;
      best = i; bs = sc;
    }
    if (best !== i0) { P = Q.setp(P, p.path, p.vals[best]); const x = js[best]; log.push(`проход ${pass + 1}: ${Q.pname(p.path)} ${v0} → ${p.vals[best]}: J ${Q.sg(cur.j)} → ${Q.sg(x.j)} (мин ${Q.sg(x.mn)}), J23 ${Q.sg(cur.j23)} → ${Q.sg(x.j23)} (мин ${Q.sg(x.mn23)})`); cur = x; moved++; }
  }
  if (!moved) break;
}
const ch = Q.PARAMS.filter((p) => Q.getp(P, p.path) !== Q.getp(P0s, p.path));
console.log(`спуск «без пострадавших»: конфигураций ${n}; изменено ${ch.length} пар., ${distS(P)} шагов; J ${Q.sg(cur.j)}, J23 ${Q.sg(cur.j23)}`); log.forEach((l) => console.log('  ' + l));
const score = (h) => h.exrnd + h.n100.m + h.h2.m;
const hs = Q.holdP(P0s); console.log(`упрощения (hv2 > 110 → ×2, К-D ×2) к combo8: J ${Q.sg(ev(P0s).j)} | ${hs.s} | сводная ${Q.sg(score(hs))}`);
const h = Q.holdP(P); console.log(`упрощения + спуск к combo8: ${h.s} | сводная ${Q.sg(score(h))}`);
let seed = 4242; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
function randomLike(np, steps) { for (;;) { const ps = [...Q.PARAMS].filter((p) => p.path !== 'hv.m1' && p.path !== 'kd.m').sort(() => rnd() - 0.5).slice(0, np); let R = Q.deep(P0s), ok = true; const st = ps.map(() => 1); for (let k = np; k < steps; k++) st[Math.floor(rnd() * np)]++;
  ps.forEach((p, q) => { const i0 = p.vals.indexOf(Q.getp(P0s, p.path)), dir = rnd() < 0.5 ? -1 : 1; let i = i0 + dir * st[q]; if (i < 0 || i >= p.vals.length) i = i0 - dir * st[q]; if (i < 0 || i >= p.vals.length) { ok = false; return; } R = Q.setp(R, p.path, p.vals[i]); }); if (ok && distS(R) === steps) return R; } }
if (ch.length) { const arr = []; for (let k = 0; k < 60; k++) arr.push(score(Q.holdP(randomLike(ch.length, distS(P))))); const s = [...arr].sort((a, b) => a - b);
  console.log(`«ноль» (60 случайных ${ch.length} пар. / ${distS(P)} шагов поверх упрощений): сводная мед ${Q.sg(s[30])} p95 ${Q.sg(s[56])} макс ${Q.sg(s[59])}; спуск выше ${arr.filter((x) => x < score(h)).length}/60`); }
fs.writeFileSync(Q.LOG + 'r9.json', JSON.stringify({ P, P0s, log }));
