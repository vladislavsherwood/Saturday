/* c8, круг 0: стенд — черновик combo7 (151 правило) = мини 23 + множитель (BASEX), равенство форм; сверка с cmp_all; новые ряды сейчас. Лог scratchpad/c8/r0.txt */
const K = require('./c8_lib.js'), { C } = K;
K.tee('r0');
let t = Date.now();
console.log('наибольшее расхождение итога монеты (151 правило списком против мини + множитель):', K.eqCheck().toExponential(2), `(${((Date.now() - t) / 1000).toFixed(1)} с)`);
t = Date.now();
C.run('черновик combo7 (151) к себе', C.S7, C.polW);
console.log(`(${((Date.now() - t) / 1000).toFixed(1)} с)`); t = Date.now();
K.run('мини + множитель к черновику', K.POL0);
console.log(`(${((Date.now() - t) / 1000).toFixed(1)} с)`);
C.O.base('c6'); C.run('черновик к combo6', C.S7, C.polW); C.O.base('c7');
for (const d of ['2018-12-15', '2020-03-15', '2021-04-15', '2021-11-10', '2022-06-20', '2022-11-20', '2024-03-15', '2025-10-10', '2026-11-12', '2026-11-30'])
  console.log(d, Object.keys(K.M).map((k) => `${k.slice(3)} ${(+K.mAt(k, d)).toFixed(2)}`).join(' '));
