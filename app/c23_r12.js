/* c23 круг 12: докупка резерва на запахе дна только у крупных (в круге 7 (б) крупные +0,03…+0,13, альты и мемы — минус) и урезание паники только в «молодом дорогом» медведе (возраст 20–300 дн, цена > 2×200 нед). */
const B = require('./c22_lib.js'); const I = require('./c23_ind.js'); const { F75p } = B; const fs = require('fs');
const L = '/tmp/claude-0/s/340590105700/scratchpad/c23/r12.txt'; fs.writeFileSync(L, ''); const lg = console.log; console.log = (...a) => { lg(...a); fs.appendFileSync(L, a.join(' ') + '\n'); };
const g = (X, k, j) => I.get(X, k)[j]; let n = 0; const run = (nm, a, b) => { n++; return B.scr(nm, I.wrap(F75p, a, b), { w: 46 }); };
for (const hi of [0.55, 0.6, 0.65, 0.7]) for (const k of [0.05, 0.1, 0.25]) run(`крупные: счёт≥${hi}, докупить ${k}/день`, null, (X, j) => (X.ind.isbig[j] > 0.5 && g(X, 'S', j) >= hi && g(X, 'dd', j) >= 30 ? k : 0));
for (const w of [1.5, 2, 2.5]) for (const m of [0.5]) for (const y of [0, 1]) run(`молодой дорогой: 20–300 дн, >${w}×200нед${y ? ', ставка вверх' : ''} → ×${m}`, (X, j, f) => ((f === 'buy' || f === 'rev') && g(X, 'age', j) > 20 && g(X, 'age', j) < 300 && g(X, 'dd', j) > 15 && g(X, 'w200', j) > w && (!y || g(X, 'y2', j) > 0) ? m : 1));
console.log('вариантов', n);
