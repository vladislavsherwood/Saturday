/* c8, круг 1: диагностика — отличают ли новые ряды хорошие сделки черновика combo7 от плохих (по семьям правил).
   Сделки основы (мини + множитель = 151 правило, сдвиг 0) на 81 монете (отбор + экзамен + 50 случ.); для каждой сделки — рост монеты через 90 дн (лог);
   продажа «хорошая», если монета потом дешевле. По каждому признаку — терцили значений в днях сделок семьи: средний лог-рост через 90 дн (взвеш. по сумме),
   разница T3 − T1 в целом и по половинам (до / после 2022-01-01). Лог scratchpad/c8/r1.txt */
const K = require('./c8_lib.js'), { C, L, P } = K;
K.tee('r1');
const FE = ['c8_exr30', 'c8_exr90', 'c8_exsh', 'c8_nf7', 'c8_eexr30', 'c8_puell', 'c8_hr', 'c8_st7', 'c8_st30', 'c8_st90', 'c8_basis', 'c8_basis7', 'c8_bp', 'c8_br50', 'c8_br200', 'breadth', 'c8_disp', 'c8_dispr', 'c8_corr', 'c8_sopr7', 'mvrv', 'op_dvp', 'fng'];
const H = +(process.argv[2] || 90), groups = (process.argv[3] || 'sel,ex,rnd').split(',');
const rules = C.mini.rules; const TS = K.T('2022-01-01');
const tr = [];
for (const g of groups) for (const X of L.G[g]) {
  const R = rules.filter((r) => r.conds.every((cd) => X.ind[cd.ind]));
  const { tr: t } = P.edge(X, C.mini, 0, 'full', true, K.POL0);
  for (const e of t) { if (e.i + H >= X.n) continue; const r = R[e.q]; if (!r) continue; const j = e.i - 1; const f = r.f === 'buy' && e.pan ? 'buy' : r.f;
    tr.push({ f, s: e.s, w: e.amt, y: Math.log(X.c[e.i + H] / X.c[e.i]), t: X.ind.t[e.i], v: Object.fromEntries(FE.map((k) => [k, X.ind[k] ? X.ind[k][j] : NaN])), name: X.name }); }
}
console.log(`сделок: ${tr.length}; горизонт ${H} дн; группы ${groups}`);
const fams = [...new Set(tr.map((x) => x.f))];
for (const f of fams) { const a = tr.filter((x) => x.f === f); console.log(`  ${f}: ${a.length} сделок, ${new Set(a.map((x) => x.name)).size} монет, средний рост ${(a.reduce((s, x) => s + x.y * x.w, 0) / a.reduce((s, x) => s + x.w, 0)).toFixed(3)}`); }
const wm = (a) => { const w = a.reduce((s, x) => s + x.w, 0); return w ? a.reduce((s, x) => s + x.y * x.w, 0) / w : NaN; };
const out = [];
for (const f of fams) for (const k of FE) {
  const a = tr.filter((x) => x.f === f && isFinite(x.v[k])); if (a.length < 60) continue;
  const vs = a.map((x) => x.v[k]).sort((p, q) => p - q), q1 = vs[Math.floor(vs.length / 3)], q2 = vs[Math.floor((2 * vs.length) / 3)];
  const bin = (b) => b.map((x) => (x.v[k] <= q1 ? 0 : x.v[k] <= q2 ? 1 : 2));
  const parts = (b) => { const z = bin(b); return [0, 1, 2].map((u) => b.filter((_, i) => z[i] === u)); };
  const P3 = parts(a), m = P3.map(wm), A1 = parts(a.filter((x) => x.t < TS)), A2 = parts(a.filter((x) => x.t >= TS));
  const sp = m[2] - m[0], s1 = wm(A1[2]) - wm(A1[0]), s2 = wm(A2[2]) - wm(A2[0]);
  // эпизоды: месяцы с днями T1/T3
  const nm = (arr) => new Set(arr.map((x) => Math.floor(x.t / 30))).size;
  out.push({ f, k, n: a.length, q1, q2, m, sp, s1, s2, n1: P3[0].length, n3: P3[2].length, e1: nm(P3[0]), e3: nm(P3[2]), same: Math.sign(s1) === Math.sign(s2) && isFinite(s1) && isFinite(s2) });
}
out.sort((x, y) => Math.abs(y.sp) - Math.abs(x.sp));
console.log('\nсемья | признак | сделок | пороги терцилей | лог-рост 90 дн T1 / T2 / T3 | T3−T1 | до 2022 / после | месяцев T1 / T3 | знак в обеих половинах');
for (const o of out) console.log(`${o.f} | ${o.k} | ${o.n} | ${o.q1.toFixed(2)} / ${o.q2.toFixed(2)} | ${o.m.map((x) => x.toFixed(3)).join(' / ')} | ${K.C.sg(o.sp)} | ${isFinite(o.s1) ? K.C.sg(o.s1) : '—'} / ${isFinite(o.s2) ? K.C.sg(o.s2) : '—'} | ${o.e1} / ${o.e3} | ${o.same ? 'да' : 'нет'}`);
