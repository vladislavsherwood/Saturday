/* c20 круг 8: полная проверка точки Q (SMA 50 нед. < −20%: взнос ×3 + правила ×1,5) и соседей; монеты пользователя. node c20_r8.js a | b | c */
const B = require('./c20_lib.js'); const part = process.argv[2] || 'a'; B.tee('r8' + part);
const { bm, scr, mine, mineTxt } = B;
const Q = { x: 0.2, kU: 3, kR: 1.5 };
const V = { a: [['Q: −20% взнос×3 правила×1,5', Q], ['Q0: −20% взнос×3', { x: 0.2, kU: 3 }], ['сосед x 10%', { ...Q, x: 0.1 }]],
  b: [['сосед x 30%', { ...Q, x: 0.3 }], ['сосед kU ×2', { ...Q, kU: 2 }], ['сосед kU ×5', { ...Q, kU: 5 }]],
  c: [['сосед kR ×1,25', { ...Q, kR: 1.25 }], ['сосед kR ×2', { ...Q, kR: 2 }]] }[part];
for (const [nm, o] of V) { const x = scr(nm, bm(o), { w: 30 }); if (nm.startsWith('Q')) { console.log('   ', x.r.line); console.log('    монеты пользователя:', mineTxt(mine(bm(o)))); } }
console.log('вариантов:', V.length);
