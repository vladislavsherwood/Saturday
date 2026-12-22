/* c23 круг 7: «запах дна» в стратегии: (а) без запаха покупать часть, (б) при запахе докупать резерв, (в) не продавать у дна, (г) одиночные ворота. */
const B = require('./c22_lib.js'); const I = require('./c23_ind.js'); const { F75p } = B; const fs = require('fs');
const L = '/tmp/claude-0/s/340590105700/scratchpad/c23/r7.txt'; fs.writeFileSync(L, ''); const lg = console.log; console.log = (...a) => { lg(...a); fs.appendFileSync(L, a.join(' ') + '\n'); };
const S = (X, j) => I.get(X, 'S')[j], D = (X, j) => I.get(X, 'dd')[j]; let n = 0; const run = (nm, g, bz) => { n++; return B.scr(nm, I.wrap(F75p, g, bz), { w: 44 }); };
const buy = (f) => f === 'buy', br = (f) => f === 'buy' || f === 'rev';
for (const [fn, ff] of [['паника/страх', buy], ['+разворот', br]]) for (const dd of [20, 40]) for (const lo of [0.3, 0.45]) for (const m of [0.25, 0.5]) run(`(а) ${fn}: счёт<${lo} и BTC −${dd}% → ×${m}`, (X, j, f) => (ff(f) && D(X, j) >= dd && S(X, j) < lo ? m : 1));
for (const hi of [0.55, 0.65]) for (const k of [0.1, 0.5, 1]) run(`(б) счёт≥${hi}, BTC −30%: докупить ${k} резерва/день`, null, (X, j) => (S(X, j) >= hi && D(X, j) >= 30 ? k : 0));
for (const hi of [0.55, 0.65]) for (const m of [0, 0.5]) run(`(в) счёт≥${hi}: продажи страха ×${m}`, (X, j, f) => (f === 'fear' && S(X, j) >= hi && D(X, j) >= 30 ? m : 1));
for (const m of [0.25, 0.5]) { run(`(г) ставка 2 г растёт, BTC −20%: ×${m}`, (X, j, f) => (buy(f) && D(X, j) >= 20 && I.get(X, 'y2')[j] > 0 ? m : 1)); run(`(г) цена > 1,5×200нед, BTC −20%: ×${m}`, (X, j, f) => (buy(f) && D(X, j) >= 20 && I.get(X, 'w200')[j] > 1.5 ? m : 1)); }
console.log('вариантов', n);
