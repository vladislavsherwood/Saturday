/* c15 круг 3: какие продажи combo8 окупают налог 25% (тень с налогом, без лимита; подбор — старты 2018–2021 до 2022-12-31). */
const L = require('./c15_lib.js'); L.tee('r3');
const { POL, shadow, evalRun, line, sellMod } = L;
const y = 0;
const ref = evalRun((s) => shadow(POL.full, s, { y, key: 'full' }));
line('combo8 + налог', evalRun((s) => shadow(POL.full, s, { y, tax: 0.25, key: 'full' })), ref);
let nv = 1;
const V = { 'без продаж на страхе': { fear: 0 }, 'без продаж вершин': { top: 0 }, 'без прочих продаж': { other: 0 }, 'только вершины': { fear: 0, other: 0 }, 'только страх': { top: 0, other: 0 },
  'страх ×0,5': { fear: 0.5 }, 'страх ×1,5': { fear: 1.5 }, 'вершины ×1,5': { top: 1.5 }, 'прочие ×0,5': { other: 0.5 }, 'прочие ×2': { other: 2 } };
for (const [nm, m] of Object.entries(V)) { nv++; const p = sellMod(POL.full, m); line(nm + ' + налог', evalRun((s) => shadow(p, s, { y, tax: 0.25, key: 'sm' + nm })), ref); }
console.log('вариантов', nv);
