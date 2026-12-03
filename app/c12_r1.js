/* c12 круг 1: разведка — потолок семьи лесенок и «запас резерва» (доли продаж/покупок правил поверх F75p). 12 вариантов. */
const B = require('./c12_lib.js'); B.tee('r1');
const { pv, scl, scr, CA, F75p } = B; const W0 = B.W0;
const A0 = B.POLU.c7_act;
// множитель долей правил поверх F75p: sell(a<0) × ms по семьям fam (null — все), buy (a>1): доля резерва × mb
const actM = (base, { ms = 1, mb = 1, fs = null, fb = null } = {}) => ({ ...base, c7_act: (ctx) => { let a = A0(ctx); const f = ctx.r && ctx.r.f;
  if (a < 0 && (!fs || fs.includes(f))) a = Math.max(-1, a * ms); else if (a > 1 && (!fb || fb.includes(f))) a = 1 + (a - 1) * mb; return a; } });
const withMain = (pol, m) => ({ ...pol, wick: { ...pol.wick, lv: W0.lv.map(([k, f], q) => [k, f * m[q]]) } });
const V = [
  ['F100p', CA.F(1)],
  ['F75p + осн ×1,5/1/1,5', withMain(F75p, [1.5, 1, 1.5])],
  ['F100p + осн ×1,5/1/1,5', withMain(CA.F(1), [1.5, 1, 1.5])],
  ['F75p + уровень −75% (20%) всем', (() => { const lv4 = [...W0.lv, [0.75, 0.2]]; const p = CA.F(0.75, {}, lv4); return { ...p, wick: { ...p.wick, lv: lv4 } }; })()],
  ['продажи ×1,25', actM(F75p, { ms: 1.25 })],
  ['продажи ×0,8', actM(F75p, { ms: 0.8 })],
  ['страх-продажи ×1,25', actM(F75p, { ms: 1.25, fs: ['fear'] })],
  ['памп/вершина/эйф ×1,5', actM(F75p, { ms: 1.5, fs: ['pump', 'top', 'euph', 'alt', 'qt', 'fund'] })],
  ['покупки паники ×0,75', actM(F75p, { mb: 0.75, fb: ['buy'] })],
  ['покупки паники ×1,25', actM(F75p, { mb: 1.25, fb: ['buy'] })],
  ['все покупки ×1,25', actM(F75p, { mb: 1.25 })],
];
// обвал по закрытию: вчера закрытие ≤ (1−k) × закрытие позавчера → сегодня купить f резерва (без долга паники) по закрытию
const crash = (k, f) => ({ ...F75p, h1: { trade: (c) => { const { X, j } = c; if (j < 1 || X.ind.age[j] < 60) return 0; return X.c[j] <= (1 - k) * X.c[j - 1] ? f * Math.max(0, c.cash - c.st.owed) : 0; } } });
V.push(['обвал закрытия −15% → 20% резерва', crash(0.15, 0.2)]);
for (const [nm, p] of V) scr(nm, p, { w: 34 });
console.log('вариантов:', V.length);
