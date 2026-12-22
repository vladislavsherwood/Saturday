/* c22 круг 5б: обратная гипотеза — после серии ложных сигналов семьи (через H дней цена пошла против) следующий сигнал крупнее (× dn > 1), после удачных — мельче. Только подбор. */
const B = require('./c22_lib.js'); B.tee('r5b');
const { mk } = require('./c22_r5.js');
let n = 0;
for (const g of [{ up: 1, dn: 1.5 }, { up: 0.75, dn: 1.5 }, { up: 1, dn: 1.25 }, { up: 1, dn: 1.5, side: 's' }, { up: 1, dn: 1.5, side: 'b' }, { up: 1, dn: 1.5, H: 60 }, { up: 1, dn: 1.5, N: 10, minN: 4 }]) { B.tuneOnly('обратная ' + JSON.stringify(g), mk(g)); n++; }
console.log('вариантов', n);
