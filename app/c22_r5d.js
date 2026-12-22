/* c22 круг 5г: подбор формы «продажи крупнее после промахов» — сила, семьи, без мемов. */
const B = require('./c22_lib.js'); B.tee('r5d');
const { mk } = require('./c22_r5.js');
const P0 = { up: 1, dn: 1.5, side: 's' }; let n = 0;
for (const g of [{ dn: 2 }, { dn: 3 }, { fams: ['fear'] }, { fams: ['qt', 'top', 'pump', 'alt', 'euph', 'rev'] }, { nomeme: true }, { N: 8, minN: 3 }, { H: 45 }, { H: 90 }, { lo: 0.2 }, { minN: 2 }]) { B.tuneOnly('5г ' + JSON.stringify(g), mk({ ...P0, ...g })); n++; }
console.log('вариантов', n);
