/* c9o, круг 7: порядок правил — все перестановки соседних правил (22) и перенос каждого правила на 1–2 места; на подборе J (отбор h1) и J23 (до 2023);
   на непросмотренных — только те, что на обоих подборах > 0 (или ≈ 0 и меняют список). Лог scratchpad/c9o/r7.txt */
const Q = require('./c9o_lib.js');
Q.tee('r7');
const seen = new Set(); const V = [];
const o0 = Q.P0.order;
for (let k = 0; k < o0.length; k++) for (const d of [-2, -1, 1, 2]) { const t = k + d; if (t < 0 || t >= o0.length) continue; const o = [...o0]; const [x] = o.splice(k, 1); o.splice(t, 0, x); const key = o.join(','); if (seen.has(key)) continue; seen.add(key); V.push([`«${Q.NAMES[x]}» ${d > 0 ? 'ниже' : 'выше'} на ${Math.abs(d)}`, o]); }
let n = 0, nh = 0;
for (const [nm, o] of V) {
  const P = { ...Q.deep(Q.P0), order: o }; const a = Q.JP(P), b = Q.JP23(P); n++;
  if (Math.abs(a.j) < 1e-6 && Math.abs(b.j) < 1e-6) continue;
  let s = `${nm.padEnd(44)} J ${Q.sg(a.j)} ${a.u}/${a.d} | J23 ${Q.sg(b.j)} ${b.u}/${b.d}`;
  if (a.j > 0.002 && b.j > 0.002) { const h = Q.holdP(P); nh++; s += ` || ${h.s}`; }
  console.log(s);
}
console.log(`перестановок: ${n} (без эффекта на подборе: ${n - V.filter(() => true).length + 0}), на непросмотренных: ${nh}`);
