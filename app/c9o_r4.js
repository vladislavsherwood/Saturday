/* c9o, круг 4: кандидаты круга 3 на непросмотренных наборах + «ноль»: случайные конфигурации того же масштаба (то же число изменённых параметров и шагов сетки,
   случайные параметры и направления), каждая — на подборе и на непросмотренных. Лог scratchpad/c9o/r4.txt, данные r4.json */
const fs = require('fs');
const Q = require('./c9o_lib.js');
Q.tee('r4');
const R3 = JSON.parse(fs.readFileSync(Q.LOG + 'r3.json', 'utf8'));
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const score = (h) => h.exrnd + h.n100.m + h.h2.m; // сводная прибавка на непросмотренных (для сравнения с «нулём»)
function randomLike(np, steps) {
  for (;;) {
    const ps = [...Q.PARAMS].sort(() => rnd() - 0.5).slice(0, np); let P = Q.deep(Q.P0), left = steps, ok = true;
    const st = ps.map(() => 1); for (let k = np; k < steps; k++) st[Math.floor(rnd() * np)]++;
    ps.forEach((p, q) => { const dir = rnd() < 0.5 ? -1 : 1; let i = p.i0 + dir * st[q]; if (i < 0 || i >= p.vals.length) i = p.i0 - dir * st[q]; if (i < 0 || i >= p.vals.length) { ok = false; return; } P = Q.setp(P, p.path, p.vals[i]); });
    if (ok && Q.dist(P) === steps) return P;
  }
}
const out = { cand: {}, null: {} };
for (const lam of ['0.01', '0.005', '0.02']) {
  const P = R3[lam].P, h = Q.holdP(P), j = Q.JP(P), np = Q.PARAMS.filter((p) => Q.getp(P, p.path) !== Q.getp(Q.P0, p.path)).length, steps = Q.dist(P);
  console.log(`кандидат λ ${lam} (${np} пар., ${steps} шагов): подбор J ${Q.sg(j.j)} | ${h.s} | сводная ${Q.sg(score(h))}`);
  out.cand[lam] = { np, steps, J: j.j, h: { exrnd: h.exrnd, n100: h.n100, h2: h.h2, m81: h.m81, strict: h.strict, ok: h.ok, score: score(h), s: h.s } };
  const N = lam === '0.01' ? 120 : 60, arr = [];
  for (let k = 0; k < N; k++) { const Pr = randomLike(np, steps), jr = Q.JP(Pr), hr = Q.holdP(Pr); arr.push({ J: jr.j, sc: score(hr), exrnd: hr.exrnd, n100: hr.n100.m, h2: hr.h2.m, ok: hr.ok }); }
  const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const Js = arr.map((x) => x.J), Ss = arr.map((x) => x.sc);
  console.log(`  «ноль» (${N} случайных того же масштаба): подбор J мед ${Q.sg(q(Js, 0.5))} p95 ${Q.sg(q(Js, 0.95))} макс ${Q.sg(Math.max(...Js))}; непросмотренные сводная мед ${Q.sg(q(Ss, 0.5))} p95 ${Q.sg(q(Ss, 0.95))} макс ${Q.sg(Math.max(...Ss))}; ★ у случайных ${arr.filter((x) => x.ok).length}`);
  console.log(`  ранг кандидата: подбор — выше ${arr.filter((x) => x.J < j.j).length}/${N}; непросмотренные — выше ${arr.filter((x) => x.sc < score(h)).length}/${N}`);
  out.null[lam] = arr;
}
fs.writeFileSync(Q.LOG + 'r4.json', JSON.stringify(out));
